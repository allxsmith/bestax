import { useLayoutEffect, useRef } from 'react';
import { Block, Box, Button, Buttons, TextArea } from '@allxsmith/bestax-bulma';
import { Markdown } from '@allxsmith/bestax-ai';

/*
 * The chat demo's interface, built by hand from bestax-bulma's parts: the
 * window, the thread, an entry in it, the starter prompts and the composer.
 * They're named for the demo, not for the AI kit's components.
 *
 * The AI kit's own chat components (#2459) take these parts' places as they
 * land, so this is the one file that changes then. ChatDemo.js holds the chat
 * itself (useChat and the script) and keeps working unchanged.
 */

/** Rendered inside the demo's shadow root, beside bestax.css. */
export const DEMO_CSS = `
  .chat-demo {
    display: flex;
    flex-direction: column;
    padding: 0;
    overflow: hidden;
  }
  .chat-demo-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.5rem 0.75rem 0.5rem 1rem;
    border-bottom: 1px solid var(--bulma-border-weak);
  }
  .chat-demo-name {
    margin: 0;
    font-weight: var(--bulma-weight-semibold);
    color: var(--bulma-text-strong);
  }
  .chat-demo-thread {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    height: 28rem;
    padding: 1rem;
    overflow-y: auto;
  }
  .chat-demo-empty {
    margin: auto;
    text-align: center;
    color: var(--bulma-text-weak);
  }
  .chat-demo-user {
    align-self: flex-end;
    max-width: 85%;
    margin: 0;
    padding: 0.5rem 0.875rem;
    border-radius: var(--bulma-radius-large);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .chat-demo-reply {
    min-width: 0;
  }
  .chat-demo-reply .content > :first-child {
    margin-top: 0;
  }
  .chat-demo-caret {
    display: inline-block;
    width: 0.5em;
    height: 1em;
    vertical-align: text-bottom;
    background-color: currentColor;
  }
  .chat-demo-starters {
    padding: 0 1rem;
  }
  .chat-demo-starters .buttons {
    margin-bottom: 0;
  }
  .chat-demo-composer {
    display: flex;
    align-items: flex-end;
    gap: 0.5rem;
    padding: 0.75rem 1rem 1rem;
  }
  .chat-demo-composer .field,
  .chat-demo-composer .control {
    flex: 1;
    min-width: 0;
    margin: 0;
  }
  @media screen and (max-width: 768px) {
    .chat-demo-thread {
      height: 24rem;
    }
  }
`;

/**
 * The links a reply may make: to this site, such as the guide. Defined once,
 * since Markdown asks for an `allowUrl` that stays the same from render to
 * render. The demo renders only in the browser.
 */
const sameSite = url => url.origin === window.location.origin;

/** A message's text, from its text parts. */
const textOf = message =>
  message.parts.map(part => (part.type === 'text' ? part.text : '')).join('');

/** The window around the chat, with its name and a way to start over. */
export function DemoWindow({ name, onNewChat, children }) {
  return (
    <Box className="chat-demo">
      <div className="chat-demo-bar">
        <p className="chat-demo-name">{name}</p>
        <Button size="small" onClick={onNewChat}>
          New chat
        </Button>
      </div>
      {children}
    </Box>
  );
}

/**
 * The messages, in a log. Its live region is off: a screen reader isn't read
 * a reply as it streams, or one the demo plays by itself, and the demo's
 * status region says when a reply the reader asked for starts and ends.
 *
 * It stays scrolled to the newest text until the reader scrolls up, by any
 * amount, with a wheel, the keyboard or a touch, and scrolls with the
 * keyboard too. A new `turn`, such as the count of questions, scrolls it back
 * down and follows the text again, so a question asked while scrolled up
 * isn't added out of sight.
 */
export function DemoThread({ busy, turn, empty, children }) {
  const ref = useRef(null);
  const atBottom = useRef(true);
  const lastTop = useRef(0);
  const lastTurn = useRef(turn);
  const leaveBottom = () => {
    atBottom.current = false;
  };

  useLayoutEffect(() => {
    if (lastTurn.current !== turn) {
      lastTurn.current = turn;
      atBottom.current = true;
    }
    const node = ref.current;
    if (node && atBottom.current) {
      node.scrollTop = node.scrollHeight;
      // A shorter thread clamps the position lower. Record it, or the scroll
      // event it fires reads as the reader scrolling up and stops following.
      lastTop.current = node.scrollTop;
    }
  });

  return (
    <div
      ref={ref}
      className="chat-demo-thread"
      role="log"
      aria-live="off"
      aria-label="Conversation"
      aria-busy={busy}
      tabIndex={0}
      onWheel={event => {
        if (event.deltaY < 0) leaveBottom();
      }}
      onKeyDown={event => {
        if (['ArrowUp', 'PageUp', 'Home'].includes(event.key)) leaveBottom();
      }}
      onScroll={event => {
        // Following the text only ever scrolls down, so a move up is the
        // reader's, however small.
        const node = event.currentTarget;
        if (node.scrollTop < lastTop.current) leaveBottom();
        else if (node.scrollHeight - node.scrollTop - node.clientHeight < 24) {
          atBottom.current = true;
        }
        lastTop.current = node.scrollTop;
      }}
    >
      {empty ? <p className="chat-demo-empty">{empty}</p> : children}
    </div>
  );
}

/** One message: the user's in a bubble, a reply as markdown. */
export function DemoEntry({ message }) {
  if (message.role === 'user') {
    return (
      <Block
        className="chat-demo-user"
        mb="0"
        bgColor="primary"
        backgroundColorShade="soft"
        textColor="primary"
        colorShade="bold"
      >
        <span className="is-sr-only">You: </span>
        {textOf(message)}
      </Block>
    );
  }
  const texts = message.parts.filter(part => part.type === 'text');
  const waiting =
    texts.length === 0 &&
    (message.status === 'pending' || message.status === 'streaming');
  // A reply stopped before its first word has nothing to show.
  if (texts.length === 0 && !waiting) return null;
  return (
    <div className="chat-demo-reply">
      <span className="is-sr-only">Assistant: </span>
      {texts.map(part => (
        <Markdown
          key={part.id}
          content={part.text}
          isStreaming={part.state === 'streaming'}
          showCaret
          linkTarget="_self"
          allowUrl={sameSite}
          codeBlockProps={{ defaultWrap: true, size: 'small' }}
        />
      ))}
      {waiting && <span className="chat-demo-caret" aria-hidden="true" />}
    </div>
  );
}

/** The starter prompts, which send themselves when pressed. */
export function DemoStarters({ prompts, onPick }) {
  return (
    <div
      className="chat-demo-starters"
      role="group"
      aria-label="Starter prompts"
    >
      <Buttons>
        {prompts.map(prompt => (
          <Button
            key={prompt}
            size="small"
            isRounded
            color="primary"
            isOutlined
            onClick={() => onPick(prompt)}
          >
            {prompt}
          </Button>
        ))}
      </Buttons>
    </div>
  );
}

/**
 * The field the user writes in, with one button that's Send, or Stop while a
 * reply streams, so focus stays on it as it changes. Enter sends, Shift+Enter
 * adds a line, and Enter that ends an IME composition is left to the IME:
 * Safari sends that one after the composition ends, with keyCode 229.
 */
export function DemoComposer({ value, onChange, onSend, onStop, busy }) {
  return (
    <form
      className="chat-demo-composer"
      onSubmit={event => event.preventDefault()}
    >
      <TextArea
        aria-label="Message"
        placeholder="Write a message"
        hasAutoSize
        minRows={1}
        maxRows={4}
        value={value}
        onChange={event => onChange(event.target.value)}
        onKeyDown={event => {
          if (
            event.key === 'Enter' &&
            !event.shiftKey &&
            !event.nativeEvent.isComposing &&
            event.keyCode !== 229
          ) {
            event.preventDefault();
            if (!busy) onSend();
          }
        }}
      />
      {/* Always type="button", with the action in onClick: a press on Stop
          re-renders it as Send before the click's default action runs, so a
          submit button would send whatever is in the field. */}
      <Button
        type="button"
        color={busy ? undefined : 'primary'}
        onClick={busy ? onStop : onSend}
      >
        {busy ? 'Stop' : 'Send'}
      </Button>
    </form>
  );
}
