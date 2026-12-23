import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  Block,
  Box,
  Breadcrumb,
  Button,
  Checkbox,
  Column,
  Columns,
  DescriptionList,
  Dropzone,
  EmptyState,
  Flex,
  Icon,
  Paragraph,
  Span,
  Steps,
  Title,
} from '@allxsmith/bestax-bulma';
import { SectionBox } from '../blocks/section-box';
import { portalApi } from '../api';
import { KIDS, STATE_TONES, type Work } from '../data/seed';
import { dueDay, say, shortDay } from '../dates';
import { MarkTag, SoftTag, SubjectTile } from '../composites/Parts';
import { usePortal } from '../composites/usePortal';
import { useSend } from '../composites/useSend';
import { WriteMessage } from '../composites/WriteMessage';

/** Hands in the diorama's research notes: files, then one button. */
function HandIn({ work, notes }: { work: Work; notes?: string[] }) {
  const [files, setFiles] = useState<File[]>([]);
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [send, problem] = useSend();
  const picker = useRef<HTMLInputElement>(null);
  // Once the message is on the page, so a screen reader reads it with the field.
  const [misses, setMisses] = useState(0);
  useEffect(() => {
    if (misses) picker.current?.focus();
  }, [misses]);
  // The button goes once the notes are in, so focus moves to what says so.
  const sending = useRef(false);
  const receipt = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!sending.current || !notes) return;
    sending.current = false;
    receipt.current?.focus();
  }, [notes]);
  if (notes)
    return (
      <SectionBox icon="circle-check" title="Research notes" mb="5">
        <div ref={receipt} tabIndex={-1}>
          <Box
            shadow="shadowless"
            bgColor="success"
            backgroundColorShade="soft"
            textColor="success"
            colorShade="bold"
            mb="4"
          >
            Handed in today. {KIDS[work.kid].teacher} will see them in the
            morning.
          </Box>
        </div>
        <ul role="list" aria-label="Files handed in">
          {notes.map(name => (
            <li key={name} className="shrinks">
              <Icon name="file-lines" /> {name}
            </li>
          ))}
        </ul>
        <Paragraph mt="4">Next: build the diorama, by January 15.</Paragraph>
      </SectionBox>
    );
  return (
    <SectionBox
      icon="cloud-arrow-up"
      title="Research notes"
      note="Due this Friday, December 18"
      mb="5"
    >
      <Dropzone
        ref={picker}
        label="Files"
        accept="application/pdf,image/jpeg,image/png"
        multiple
        maxSize={10_000_000}
        hint="PDF, JPG or PNG, up to 10 MB each"
        onFilesChange={next => {
          setFiles(next);
          if (next.length) setMissing(false);
        }}
        color={missing ? 'danger' : undefined}
        message={missing ? 'Add a file before you hand it in.' : undefined}
      />
      <Flex justifyContent="flex-end" mt="4">
        <Button
          color="primary"
          isLoading={busy}
          onClick={async () => {
            if (!files.length) {
              setMissing(true);
              setMisses(n => n + 1);
              return;
            }
            setBusy(true);
            sending.current = true;
            const done = await send(() =>
              portalApi.handIn(files.map(file => file.name))
            );
            setBusy(false);
            if (!done) sending.current = false;
          }}
        >
          <Icon name="paper-plane" />
          <Span>Hand in the notes</Span>
        </Button>
      </Flex>
      {problem}
    </SectionBox>
  );
}

export function Assignment() {
  const { id } = useParams();
  const { work, checks, notes } = usePortal();
  const [send, problem] = useSend();
  const [asking, setAsking] = useState(false);
  const w = work.find(one => one.id === id);
  if (!w)
    return (
      <Box>
        <EmptyState
          icon={<Icon name="magnifying-glass" />}
          title="No homework at this address"
          titleAs="h1"
        >
          <EmptyState.Actions>
            <Button as={Link} to="/app/homework">
              See all the homework
            </Button>
          </EmptyState.Actions>
        </EmptyState>
      </Box>
    );
  const child = KIDS[w.kid];
  const step = w.steps?.findIndex(s => !s.done) ?? -1;
  return (
    <>
      <Breadcrumb mb="4">
        <li>
          <Link
            to={`/app/homework${w.kid === 'ollie' ? '' : `?child=${w.kid}`}`}
          >
            Homework
          </Link>
        </li>
        <li className="is-active">
          <a aria-current="page">{w.title}</a>
        </li>
      </Breadcrumb>
      <Box mb="5">
        <Flex
          alignItems="flex-start"
          justifyContent="space-between"
          flexWrap="wrap"
          gap="3"
        >
          <Flex alignItems="flex-start" gap="3" className="shrinks">
            <SubjectTile subject={w.subject} icon={w.icon} size={52} />
            <Block mb="0" className="shrinks">
              <Title as="h1" textSize="4" mb="1">
                {w.title}
              </Title>
              <Paragraph mb="2">
                {child.name}, {child.grade.toLowerCase()} · {w.subject} · due{' '}
                {dueDay(w.due).toLowerCase() === 'tomorrow'
                  ? 'tomorrow'
                  : say(w.due, {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    })}
              </Paragraph>
              <SoftTag tone={STATE_TONES[w.state]}>{w.state}</SoftTag>
            </Block>
          </Flex>
          <Button onClick={() => setAsking(true)}>
            <Icon name="paper-plane" />
            <Span>Ask {child.teacher}</Span>
          </Button>
        </Flex>
        {w.steps && (
          <Steps
            aria-label="Its steps"
            size="small"
            mobileMode="compact"
            value={step === -1 ? w.steps.length : step}
            items={w.steps.map(s => ({ label: s.title }))}
            mt="5"
          />
        )}
      </Box>
      <Columns isDesktop>
        <Column sizeDesktop="two-thirds">
          <SectionBox icon="file-lines" title="What to do" mb="5">
            <Paragraph mb="4">{w.about}</Paragraph>
            {w.checks && (
              <ul role="list" aria-label="To check off at home">
                {w.checks.map((text, k) => {
                  const key = `${w.id}:${k}`;
                  return (
                    <li key={key}>
                      <Checkbox
                        checked={checks.includes(key)}
                        onChange={event => {
                          const on = event.target.checked;
                          void send(() => portalApi.check(key, on));
                        }}
                      >
                        {text}
                      </Checkbox>
                    </li>
                  );
                })}
              </ul>
            )}
          </SectionBox>
          {w.id === 'diorama' && <HandIn work={w} notes={notes} />}
          {w.mark && (
            <SectionBox icon="circle-check" title="How it went">
              <MarkTag mark={w.mark} />
              <Paragraph mt="3">
                “{w.note}” {child.teacher}
              </Paragraph>
            </SectionBox>
          )}
        </Column>
        <Column>
          <SectionBox icon="circle-info" title="Details">
            <DescriptionList>
              <DescriptionList.Item label="Given" value={shortDay(w.set)} />
              <DescriptionList.Item label="Due" value={shortDay(w.due)} />
              {w.on && (
                <DescriptionList.Item label={w.state} value={shortDay(w.on)} />
              )}
              <DescriptionList.Item label="Teacher" value={child.teacher} />
              {w.steps?.map(s => (
                <DescriptionList.Item
                  key={s.title}
                  label={s.title}
                  value={
                    s.done
                      ? `Done ${shortDay(s.done)}`
                      : `Due ${shortDay(s.due)}`
                  }
                />
              ))}
            </DescriptionList>
          </SectionBox>
        </Column>
      </Columns>
      <WriteMessage
        open={asking}
        onClose={() => setAsking(false)}
        to={child.teacher}
      />
      {problem}
    </>
  );
}
