import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Link,
  useLocation,
  useNavigationType,
  useParams,
  useSearchParams,
} from 'react-router';
import {
  Avatar,
  Block,
  Box,
  Button,
  Column,
  Columns,
  Content,
  EmptyState,
  Flex,
  Icon,
  Paragraph,
  Span,
  StatusRegion,
  Strong,
  Tabs,
  TextArea,
  Title,
} from '@allxsmith/bestax-bulma';
import { portalApi } from '../api';
import { KIDS, TODAY, type Message, type Thread } from '../data/seed';
import { shortDay } from '../dates';
import { PageHeader } from '../composites/PageHeader';
import { KidTag } from '../composites/Parts';
import { useNarrow } from '../composites/useNarrow';
import { usePortal } from '../composites/usePortal';
import { useSend } from '../composites/useSend';
import { WriteMessage } from '../composites/WriteMessage';

const saySent = () => 'Message sent.';

const FILTERS = ['All', 'Teachers', 'School', 'PTA'] as const;

const Face = ({ thread: t, size = 36 }: { thread: Thread; size?: number }) => (
  <Avatar
    name={t.with.replace(/^(Ms|Mr|Coach)\.? /, '')}
    icon={t.icon && <Icon name={t.icon} />}
    color={t.tone}
    size={size}
    aria-hidden
  />
);

const sent = (m: Message) =>
  m.day === TODAY ? m.time : `${shortDay(m.day)}, ${m.time}`;

function ThreadRow({
  thread: t,
  open,
  search,
  beside,
}: {
  thread: Thread;
  open: boolean;
  /** The filter, as the address has it, so opening a message keeps it. */
  search: string;
  /** Whether the message opens beside the list, which then stays where it is. */
  beside: boolean;
}) {
  const last = t.messages.at(-1)!;
  return (
    <li className="ruled-row">
      <Flex
        gap="2"
        px="4"
        py="3"

        bgColor={open ? 'link' : undefined}
        backgroundColorShade={open ? 'soft' : undefined}
      >
        <Face thread={t} />
        <Block mb="0" flexGrow="1" className="shrinks">
          <Flex justifyContent="space-between" gap="1">
            <Span textWeight={t.unread ? 'bold' : undefined}>{t.with}</Span>
            <Span textSize="7" flexShrink="0">
              {last.day === TODAY ? last.time : shortDay(last.day)}
            </Span>
          </Flex>
          <Link
            to={{ pathname: `/app/messages/${t.id}`, search }}
            preventScrollReset={beside}
            aria-current={open ? 'page' : undefined}
          >
            {/* The link's own color is hard to read on the open one's fill. */}
            <Span
              textColor={open ? 'link' : undefined}
              colorShade={open ? 'bold' : undefined}
            >
              {t.subject}
            </Span>
          </Link>
          {t.unread && (
            <Paragraph textSize="7" textColor="link" colorShade="bold">
              Unread
            </Paragraph>
          )}
        </Block>
      </Flex>
    </li>
  );
}

function Bubble({ thread, message: m }: { thread: Thread; message: Message }) {
  const mine = m.from === 'me';
  return (
    <li>
      <Flex justifyContent={mine ? 'flex-end' : 'flex-start'} gap="2" mb="4">
        {!mine && <Face thread={thread} size={32} />}
        <Box
          hasShadow={false}
          p="4"
          mb="0"
          className="shrinks"
          bgColor={mine ? 'link' : 'scheme-main-bis'}
          backgroundColorShade={mine ? 'soft' : undefined}
        >
          <Paragraph textSize="7" mb="1">
            <Strong>{mine ? 'You' : m.from}</Strong> · {sent(m)}
          </Paragraph>
          <Content mb="0">
            {m.text.map(line => (
              <p key={line}>{line}</p>
            ))}
            {m.list && (
              <ul>
                {m.list.map(line => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}
          </Content>
        </Box>
      </Flex>
    </li>
  );
}

function Conversation({ thread: t }: { thread: Thread }) {
  const [send, problem] = useSend();
  const [busy, setBusy] = useState(false);
  const [missing, setMissing] = useState(false);
  const [replies, setReplies] = useState<{ id: string }[]>([]);
  const box = useRef<HTMLTextAreaElement>(null);
  // Once the message is on the page, so a screen reader reads it with the field.
  const [misses, setMisses] = useState(0);
  useEffect(() => {
    if (misses) box.current?.focus();
  }, [misses]);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const text = box.current?.value.trim() ?? '';
    if (!text) {
      setMissing(true);
      setMisses(n => n + 1);
      return;
    }
    setMissing(false);
    setBusy(true);
    const done = await send(() => portalApi.reply(t.id, text));
    setBusy(false);
    if (done && box.current) {
      box.current.value = '';
      setReplies(now => [...now, { id: `reply-${now.length}` }]);
    }
  };
  return (
    <Box role="region" aria-label={t.subject}>
      <Flex alignItems="center" flexWrap="wrap" gap="2" mb="5">
        <Face thread={t} size={40} />
        <Block mb="0" flexGrow="1" className="shrinks">
          <Title as="h2" textSize="5" mb="1">
            {t.subject}
          </Title>
          <Paragraph>
            {t.with}, {t.role.toLowerCase()}
          </Paragraph>
        </Block>
        {t.kid && <KidTag kid={t.kid} />}
      </Flex>
      <ul role="list" aria-label="Messages">
        {t.messages.map((m, k) => (
          <Bubble key={k} thread={t} message={m} />
        ))}
      </ul>
      <form onSubmit={submit} noValidate>
        <TextArea
          ref={box}
          label={`Reply to ${t.with}`}
          rows={3}
          color={missing ? 'danger' : undefined}
          message={
            missing
              ? 'Write a few words first.'
              : 'The school replies on school days, 8 AM to 4 PM.'
          }
          messageColor={missing ? 'danger' : undefined}
        />
        <Flex justifyContent="flex-end">
          <Button color="primary" type="submit" isLoading={busy}>
            <Icon name="paper-plane" />
            <Span>Send</Span>
          </Button>
        </Flex>
      </form>
      <StatusRegion items={replies} describe={() => 'Reply sent.'} />
      {problem}
    </Box>
  );
}

export function Messages() {
  const { threads, refresh } = usePortal();
  const { id } = useParams();
  const [params] = useSearchParams();
  const narrow = useNarrow();
  const [writing, setWriting] = useState(false);
  const show = params.get('show') ?? 'All';
  const shown = threads.filter(t => show === 'All' || t.kind === show);
  const open =
    threads.find(t => t.id === id) ?? (narrow ? undefined : shown[0]);
  const unread = open?.unread ? open.id : undefined;
  // Opening a message reads it.
  useEffect(() => {
    if (unread) void portalApi.read(unread).then(() => refresh());
  }, [unread, refresh]);
  const reading = Boolean(narrow && id && open);
  // A message just written opens here, with this in the page's state. The
  // state outlives a reload and a step back, which say nothing.
  const state = useLocation().state as { sent?: boolean } | null;
  const isNew = useNavigationType() === 'PUSH' && state?.sent;
  return (
    <>
      <PageHeader
        title="Messages"
        description={`Notes from ${KIDS.ollie.name}’s and ${KIDS.mila.name}’s teachers, the office and the PTA.`}
        actions={
          <Button color="primary" onClick={() => setWriting(true)}>
            <Icon name="pen-to-square" />
            <Span>New message</Span>
          </Button>
        }
      />
      {reading && (
        <Paragraph mb="4">
          <Icon name="arrow-left" size="small" />{' '}
          <Link to={{ pathname: '/app/messages', search: params.toString() }}>
            {show === 'All' ? 'All messages' : show}
          </Link>
        </Paragraph>
      )}
      <Columns isDesktop>
        {!reading && (
          <Column sizeDesktop="one-third">
            <Tabs mb="4" aria-label="Which messages">
              <ul>
                {FILTERS.map(name => (
                  <Tabs.Item key={name} active={name === show}>
                    <Link
                      to={name === 'All' ? '?' : `?show=${name}`}
                      preventScrollReset
                      aria-current={name === show ? 'true' : undefined}
                    >
                      {name}
                    </Link>
                  </Tabs.Item>
                ))}
              </ul>
            </Tabs>
            <Box p="0">
              <ul role="list" aria-label="Conversations">
                {shown.map(t => (
                  <ThreadRow
                    key={t.id}
                    thread={t}
                    open={!narrow && t === open}
                    search={params.toString()}
                    beside={!narrow}
                  />
                ))}
              </ul>
            </Box>
          </Column>
        )}
        <Column>
          {open ? (
            <Conversation key={open.id} thread={open} />
          ) : (
            !narrow && (
              <Box>
                <EmptyState
                  icon={<Icon name="comments" />}
                  title="No messages here"
                  titleAs="h2"
                />
              </Box>
            )
          )}
        </Column>
      </Columns>
      <StatusRegion items={isNew && id ? [{ id }] : []} describe={saySent} />
      <WriteMessage open={writing} onClose={() => setWriting(false)} />
    </>
  );
}
