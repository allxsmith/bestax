// The open conversation: beside its list, on its own with the team's notes
// next to it, or as the whole page on a phone.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Block,
  Flex,
  IconButton,
  ScrollArea,
  Span,
  Splitter,
  Tabs,
  Title,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from '../blocks/pale-tones';
import { useScrollPlace } from '../blocks/scroll-memory';
import type { Conversation } from '../data/seed';
import { About, Happened } from './About';
import { useNarrow, useRoomy } from './media';
import { Notes } from './Notes';
import { ReplyBox, type Writing } from './ReplyBox';
import { Subject, Thread } from './Thread';
import { Toolbar } from './Toolbar';
import { useApp } from './useApp';
import { useShortcuts } from './useShortcuts';

/**
 * The messages, which scroll over the reply box. The scroll-memory block
 * keeps their place, so Back opens a conversation where it was read to. It's
 * drawn anew for each conversation, so each opens at its own top.
 */
function Messages({
  mail,
  headingAs,
  withNotes,
}: {
  mail: Conversation;
  headingAs: 'h1' | 'h2';
  withNotes: boolean;
}) {
  const placeRef = useScrollPlace();
  return (
    <ScrollArea
      ref={placeRef}
      orientation="vertical"
      height="100%"
      aria-label={`Messages: ${mail.subject}`}
      className="fills"
    >
      <Block px="4" pb="4" mb="0">
        <Subject mail={mail} as={headingAs} />
        <Thread mail={mail} withNotes={withNotes} />
      </Block>
    </ScrollArea>
  );
}

export function Reader({
  mail: one,
  isAlone,
  isPreview = false,
  start,
  end,
  trail,
  onUnread,
}: {
  mail: Conversation;
  /** Whether it has the page to itself, with no list beside it. */
  isAlone: boolean;
  /** Shown because nothing was picked yet, so it stays unread. */
  isPreview?: boolean;
  /** Ahead of the buttons, such as the way back on a phone. */
  start?: ReactNode;
  end?: ReactNode;
  /** A line over the buttons: the way back, and the ones either side. */
  trail?: ReactNode;
  onUnread: () => void;
}) {
  const { act } = useApp();
  const isNarrow = useNarrow();
  const isRoomy = useRoomy();
  // Held with the conversation it's for, so each one opens on its reply.
  const [asked, setAsked] = useState<{ id: string; what: Writing }>();
  const [focusOn, setFocusOn] = useState(0);
  const [tab, setTab] = useState(0);
  // Opening a conversation reads it, once, so one marked unread stays so.
  const openedRef = useRef('');
  const { id, unread } = one;
  const writing = asked?.id === id ? asked.what : 'reply';
  const setWriting = (what: Writing) => setAsked({ id, what });
  useEffect(() => {
    if (isPreview || openedRef.current === id) return;
    openedRef.current = id;
    if (unread) void act([id], { unread: false });
  }, [act, id, isPreview, unread]);
  const write = (what: Writing) => {
    setTab(0);
    setWriting(what);
    setFocusOn(now => now + 1);
  };
  useShortcuts({ r: () => write('reply'), n: () => write('note') });

  const hasAside = isAlone && !isNarrow;
  const headingAs = isAlone ? 'h1' : 'h2';
  const messages = (
    <Messages
      key={`messages-${id}`}
      mail={one}
      headingAs={headingAs}
      withNotes={!hasAside && !isNarrow}
    />
  );
  const reply = (
    <Block px={isNarrow ? '2' : '4'} pb={isNarrow ? '2' : '4'} mb="0">
      <ReplyBox
        key={`reply-${id}`}
        mail={one}
        writing={writing}
        onWriting={setWriting}
        focusOn={focusOn}
      />
    </Block>
  );
  const main = (
    <Flex flexDirection="column" className="pane">
      {trail}
      <Toolbar
        mail={one}
        isTight={isNarrow || (!isAlone && !isRoomy)}
        start={start}
        end={end}
        onUnread={onUnread}
      />
      {isNarrow ? (
        <Tabs
          isFullwidth
          value={tab}
          onChange={setTab}
          className="reader-tabs"
          key={id}
        >
          <Tabs.List aria-label="Conversation">
            <Tabs.Tab index={0}>Messages</Tabs.Tab>
            <Tabs.Tab index={1}>
              Team notes
              {one.notes.length > 0 && (
                <PaleTag color="warning" isRounded ml="1">
                  {one.notes.length}
                </PaleTag>
              )}
            </Tabs.Tab>
          </Tabs.List>
          <Tabs.Content>
            <Tabs.Content.Item index={0}>
              {messages}
              {reply}
            </Tabs.Content.Item>
            <Tabs.Content.Item index={1} className="aside">
              <Block p="4" mb="0">
                <Notes mail={one} />
                <Block mt="5">
                  <About mail={one} />
                </Block>
                <Happened mail={one} />
              </Block>
            </Tabs.Content.Item>
          </Tabs.Content>
        </Tabs>
      ) : (
        <>
          {messages}
          {reply}
        </>
      )}
    </Flex>
  );
  if (!hasAside) return main;
  return (
    <Splitter height="100%">
      <Splitter.Pane label="Conversation" minSize="26rem" defaultSize={73}>
        {main}
      </Splitter.Pane>
      <Splitter.Pane label="About it" minSize="16rem" defaultSize={27}>
        <ScrollArea
          height="100%"
          orientation="vertical"
          aria-label="Team notes and details"
          className="tint"
        >
          <Block p="4" mb="0" className="aside">
            <Title as="h2" textSize="6" mb="2">
              Team notes
            </Title>
            <Notes mail={one} />
            <Block mt="5" pt="4" className="ruled-over">
              <About mail={one} />
            </Block>
            <Block mt="5" pt="4" className="ruled-over">
              <Happened mail={one} />
            </Block>
          </Block>
        </ScrollArea>
      </Splitter.Pane>
    </Splitter>
  );
}

/** Where it is among the list's others, and the two beside it. */
export function Place({
  at,
  of,
  onStep,
}: {
  at: number;
  of: number;
  onStep: (by: 1 | -1) => void;
}) {
  if (at < 0) return null;
  return (
    <Flex alignItems="center" gap="1" ml="auto">
      <Span textSize="7">
        {at + 1} of {of}
      </Span>
      <IconButton
        icon="chevron-up"
        color="text"
        size="small"
        aria-label="Previous conversation"
        isDisabled={at === 0}
        onClick={() => onStep(-1)}
      />
      <IconButton
        icon="chevron-down"
        color="text"
        size="small"
        aria-label="Next conversation"
        isDisabled={at === of - 1}
        onClick={() => onStep(1)}
      />
    </Flex>
  );
}
