import { useRef, useState } from 'react';
import './index.css';
import {
  Block,
  Button,
  Flex,
  Icon,
  IconButton,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  CallStrip,
  MessageFeed,
  WritingBox,
  type FeedMessage,
  type FeedPlace,
} from './blocks/message-feed';
import { BicycleDrawing, LabelsDrawing } from './drawings';
import { callAt, MESSAGES, NOW, PEOPLE, READ_UP_TO, TIME_ZONE } from './sample';

const YOU = 'casey';
// At ?read=<milliseconds>, read up to that moment.
const READ =
  Number(new URLSearchParams(window.location.search).get('read')) || READ_UP_TO;
// At ?earlier, the channel holds a call from before this one too.
const EARLIER = new URLSearchParams(window.location.search).has('earlier')
  ? [
      {
        ...callAt(0, false),
        title: 'Morning round',
        openedAt: NOW - 7_200_000,
        lines: [],
        shares: [],
      },
    ]
  : undefined;
// At ?message=<id>, ?day=<2027-01-11> or ?line=<id>, that place in the feed.
const [[name, value] = []] = [
  ...new URLSearchParams(window.location.search),
].filter(([key]) => ['message', 'day', 'line'].includes(key));
const GO_TO: FeedPlace | undefined =
  value === undefined
    ? undefined
    : name === 'day'
      ? { day: value }
      : name === 'line'
        ? { line: value }
        : { message: value };

// At ?call=over, the call was over before the page opened, and at
// ?call=private only the people in it can read it.
const CALL = new URLSearchParams(window.location.search).get('call');
const WAS_LIVE = CALL !== 'over';

// The block on its own: an invented bicycle maker's channel, a minute into a
// call. What you send and what you react to stays on the page, and the
// buttons at the top move the call along.
export default function App() {
  const [messages, setMessages] = useState<FeedMessage[]>(MESSAGES);
  const [thread, setThread] = useState<string>();
  // What opened the replies takes the focus back as they close.
  const openerRef = useRef<Element | null>(null);
  const openThread = (id: string) => {
    openerRef.current = document.activeElement;
    setThread(id);
  };
  const closeThread = () => {
    setThread(undefined);
    requestAnimationFrame(() => {
      if (openerRef.current instanceof HTMLElement) openerRef.current.focus();
    });
  };
  const [said, setSaid] = useState(8);
  const [isLive, setIsLive] = useState(WAS_LIVE);
  const [isTyping, setIsTyping] = useState(true);
  const [isDark, setIsDark] = useState(
    () => window.matchMedia('(prefers-color-scheme: dark)').matches
  );

  const call = { ...callAt(said, isLive), isPrivate: CALL === 'private' };
  const post = (message: Omit<FeedMessage, 'id' | 'at'>) =>
    setMessages(now => [
      ...now,
      {
        ...message,
        id: `m${now.length}`,
        at: NOW + (now.length - MESSAGES.length + 1) * 1000 * 25,
      },
    ]);
  const send =
    (to?: string) =>
    ({ text, files }: { text: string; files: File[] }) =>
      post({
        who: YOU,
        text,
        thread: to,
        attachments: files.map(file => ({
          kind: 'file',
          name: file.name,
          size: file.size,
        })),
      });
  const react = (id: string, emoji: string) =>
    setMessages(now =>
      now.map(message => {
        if (message.id !== id) return message;
        const all = message.reactions ?? [];
        const had = all.find(r => r.emoji === emoji);
        const who = had?.who.includes(YOU)
          ? had.who.filter(person => person !== YOU)
          : [...(had?.who ?? []), YOU];
        return {
          ...message,
          reactions: (had
            ? all.map(r => (r === had ? { emoji, who } : r))
            : [...all, { emoji, who }]
          ).filter(r => r.who.length),
        };
      })
    );
  const shared = {
    messages,
    people: PEOPLE,
    you: YOU,
    timeZone: TIME_ZONE,
    onReact: react,
    onEdit: (id: string, text: string) =>
      setMessages(now =>
        now.map(message =>
          message.id === id ? { ...message, text, isEdited: true } : message
        )
      ),
    renderPicture: ({ alt }: { alt: string }) => <BicycleDrawing alt={alt} />,
  };

  return (
    <main className="feed-page">
      <Flex
        alignItems="center"
        justifyContent="space-between"
        flexWrap="wrap"
        gap="2"
        px="4"
        py="2"
      >
        <Title as="h1" textSize="5" mb="0">
          Haywain launch
        </Title>
        <Flex gap="2" flexWrap="wrap">
          <Button
            size="small"
            isDisabled={!isLive || said > 10}
            onClick={() => setSaid(said + 1)}
          >
            Next line
          </Button>
          <Button size="small" onClick={() => setIsLive(!isLive)}>
            {isLive ? 'End the call' : 'Go back to the call'}
          </Button>
          <Button
            size="small"
            onClick={() => {
              setIsTyping(false);
              post({
                who: 'greer',
                text: 'The proof is on your desk, @Casey.',
              });
            }}
          >
            Greer writes
          </Button>
          <Button
            size="small"
            onClick={() => {
              document.documentElement.dataset.theme = isDark
                ? 'light'
                : 'dark';
              setIsDark(!isDark);
            }}
          >
            {isDark ? 'Light' : 'Dark'}
          </Button>
        </Flex>
      </Flex>
      <CallStrip call={call} />
      <div className={`feed-columns${thread ? ' has-replies' : ''}`}>
        <div className="feed-column">
          <MessageFeed
            {...shared}
            label="Haywain launch"
            readUpTo={READ}
            goTo={GO_TO}
            typing={isTyping ? ['greer'] : []}
            call={call}
            calls={EARLIER}
            callSummary={() => 'The right-hand label goes to the printer.'}
            onOpenThread={openThread}
            renderShare={() => <LabelsDrawing />}
          />
          <Block px="4" pb="3" mb="0">
            <WritingBox
              to="Haywain launch"
              people={PEOPLE.filter(person => person.id !== YOU)}
              onSend={send()}
            />
          </Block>
        </div>
        {thread && (
          <section className="feed-column is-replies" aria-label="Replies">
            <Flex alignItems="center" px="4" py="2">
              <Span textWeight="semibold" flexGrow="1">
                Replies
              </Span>
              <IconButton
                size="small"
                color="ghost"
                autoFocus
                aria-label="Close the replies"
                icon={<Icon name="xmark" />}
                onClick={closeThread}
              />
            </Flex>
            <MessageFeed {...shared} thread={thread} label="Replies" />
            <Block px="3" pb="3" mb="0">
              <WritingBox
                to="the replies"
                people={PEOPLE.filter(person => person.id !== YOU)}
                onSend={send(thread)}
              />
            </Block>
          </section>
        )}
      </div>
    </main>
  );
}
