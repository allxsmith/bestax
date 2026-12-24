// Logs a note, a call, an email or a meeting on a contact's page, with a
// follow-up task when it's wanted, and an Undo for a slip.
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  Checkbox,
  Column,
  Columns,
  Flex,
  Icon,
  Input,
  SegmentedControl,
  Select,
  Span,
  TextArea,
  Toast,
} from '@allxsmith/bestax-bulma';
import { crmApi } from '../api';
import type { Contact, Kind } from '../data/seed';
import { KIND } from './Tags';
import { useCrm } from './useCrm';
import { useSend } from './useSend';

const KINDS: Kind[] = ['call', 'email', 'meeting', 'note'];

const WORDS: Record<Kind, { did: string; outcomes?: string[] }> = {
  call: {
    did: 'Called',
    outcomes: ['Connected', 'Left a voicemail', 'No answer'],
  },
  email: { did: 'Emailed' },
  meeting: { did: 'Met with', outcomes: ['In person', 'Video call'] },
  note: { did: 'Left a note on' },
};

export function Composer({ contact }: { contact: Contact }) {
  const { deals } = useCrm();
  const [send, problem] = useSend();
  const [kind, setKind] = useState<Kind>('call');
  const [busy, setBusy] = useState(false);
  const [missing, setMissing] = useState(false);
  const [logged, setLogged] = useState<{ undo: string; label: string }>();
  const words = useRef<HTMLTextAreaElement>(null);
  // Once the message is on the page, so a screen reader reads it with the field.
  const [misses, setMisses] = useState(0);
  useEffect(() => {
    if (misses) words.current?.focus();
  }, [misses]);
  const about = deals.filter(d => d.company === contact.company && !d.lost);
  const { did, outcomes } = WORDS[kind];

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const text = (name: string) => String(data.get(name) ?? '').trim();
    if (!text('detail')) {
      setMissing(true);
      setMisses(n => n + 1);
      return;
    }
    setMissing(false);
    setBusy(true);
    const extra = [text('length'), text('outcome').toLowerCase()].filter(
      Boolean
    );
    const done = await send(async () => {
      const { undo } = await crmApi.log({
        contact: contact.id,
        deal: text('deal') || undefined,
        kind,
        title: [`${did} ${contact.name}`, ...extra].join(', '),
        detail: text('detail'),
        followUp: data.get('follow') === 'on',
      });
      setLogged({ undo, label: KIND[kind].label });
    });
    setBusy(false);
    if (done) form.reset();
  };

  return (
    <Box role="region" aria-label="Log activity" mb="5">
      <SegmentedControl
        aria-label="What to log"
        value={kind}
        onChange={value => {
          setKind(value as Kind);
          setMissing(false);
        }}
        size="small"
        mb="4"
      >
        {KINDS.map(one => (
          <SegmentedControl.Segment key={one} value={one}>
            {KIND[one].label}
          </SegmentedControl.Segment>
        ))}
      </SegmentedControl>
      <form onSubmit={submit} noValidate>
        <Columns mb="0">
          {outcomes && (
            <>
              <Column>
                <Select label="Outcome" name="outcome" isFullwidth key={kind}>
                  {outcomes.map(outcome => (
                    <option key={outcome}>{outcome}</option>
                  ))}
                </Select>
              </Column>
              <Column>
                <Input
                  label="How long"
                  name="length"
                  placeholder="Such as 15 min"
                />
              </Column>
            </>
          )}
          <Column>
            <Select label="About" name="deal" isFullwidth>
              {about.map(d => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
              <option value="">Nothing in particular</option>
            </Select>
          </Column>
        </Columns>
        <TextArea
          ref={words}
          label="What you talked about"
          name="detail"
          rows={3}
          placeholder="And what happens next"
          color={missing ? 'danger' : undefined}
          aria-invalid={missing ? true : undefined}
          message={
            missing
              ? 'Write a line, so the team knows what was said.'
              : undefined
          }
          messageColor="danger"
        />
        <Flex
          alignItems="center"
          justifyContent="space-between"
          flexWrap="wrap"
          gap="2"
        >
          <Checkbox name="follow" defaultChecked>
            Add a follow-up for Friday
          </Checkbox>
          <Button color="primary" type="submit" isLoading={busy}>
            <Icon name="check" />
            <Span>Log the {KIND[kind].label.toLowerCase()}</Span>
          </Button>
        </Flex>
      </form>
      {logged && (
        <Toast
          key={logged.undo}
          message={`${logged.label} logged on ${contact.name}’s timeline.`}
          type="success"
          duration={8000}
          pauseOnHover
          actionText="Undo"
          onAction={() => {
            void send(() => crmApi.undoLog(logged.undo));
            // The button goes with the toast, so focus moves to the box, to
            // log it again.
            words.current?.focus();
            setLogged(undefined);
          }}
          onClose={() => setLogged(undefined)}
        />
      )}
      {problem}
    </Box>
  );
}
