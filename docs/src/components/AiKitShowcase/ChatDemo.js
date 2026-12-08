import { useEffect, useMemo, useRef, useState } from 'react';
import { ConfigProvider } from '@allxsmith/bestax-bulma';
import { scriptedAdapter, useChat } from '@allxsmith/bestax-ai';
import ShadowPreview from '@site/src/components/ShadowPreview';
import {
  DEMO_CSS,
  DemoComposer,
  DemoEntry,
  DemoStarters,
  DemoThread,
  DemoWindow,
} from './ChatParts';
import { STARTERS, replyTo } from './script';

const PROMPTS = STARTERS.map(starter => starter.prompt);

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

/**
 * Whether the reader asks for reduced motion, kept up to date. Read as the
 * demo first renders, which is only ever in the browser. Safari before 14 has
 * no `addEventListener` on the query, so there it's read once.
 */
function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () => window.matchMedia(REDUCED_MOTION).matches
  );
  useEffect(() => {
    const query = window.matchMedia(REDUCED_MOTION);
    const update = () => setReduced(query.matches);
    query.addEventListener?.('change', update);
    return () => query.removeEventListener?.('change', update);
  }, []);
  return reduced;
}

/**
 * Whether the demo is on screen in a tab that's showing: its top has come a
 * fifth of the way up the viewport, and it hasn't scrolled off either edge.
 */
function useOnScreen(ref) {
  const [inView, setInView] = useState(false);
  const [tabShown, setTabShown] = useState(true);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: '0px 0px -20% 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref]);

  useEffect(() => {
    const update = () => setTabShown(document.visibilityState !== 'hidden');
    update();
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);

  return inView && tabShown;
}

/**
 * The AI kit section's live chat, on useChat with scriptedAdapter, so it
 * streams with no server and no key. A module of its own, which the section
 * loads with React.lazy once it comes near the viewport.
 *
 * - The first time it's on screen, it asks the first starter prompt itself.
 * - A reply stops when the demo scrolls out of view or the tab is hidden, and
 *   starts again from the top when it's back.
 * - With reduced motion asked for, a reply arrives whole, at once.
 */
export default function ChatDemo() {
  const reducedMotion = useReducedMotion();
  const adapter = useMemo(
    () =>
      scriptedAdapter({
        reply: ({ messages }) => {
          const question = messages
            .filter(message => message.role === 'user')
            .pop();
          return replyTo(
            question?.parts
              .map(part => (part.type === 'text' ? part.text : ''))
              .join('')
              .trim()
          );
        },
        delay: reducedMotion ? 0 : 30,
      }),
    [reducedMotion]
  );
  const { messages, status, send, stop, regenerate, setMessages } = useChat({
    adapter,
  });
  const busy = status === 'submitted' || status === 'streaming';

  const [draft, setDraft] = useState('');
  const last = messages[messages.length - 1];
  const lastReply = last?.role === 'assistant' ? last : null;

  // What the status region says: that a reply started, then that it's done.
  // Only replies the reader asked for are announced, so the one the demo
  // plays on its own doesn't speak up while someone reads elsewhere.
  const [announcing, setAnnouncing] = useState(false);
  let announcement = '';
  if (announcing && busy) announcement = 'Replying…';
  else if (announcing && lastReply?.status === 'done') {
    announcement = 'Reply finished';
  }

  const wrapperRef = useRef(null);
  const onScreen = useOnScreen(wrapperRef);

  // Plays the first starter once, the first time the demo is on screen.
  const played = useRef(false);
  useEffect(() => {
    if (!onScreen || played.current) return;
    played.current = true;
    void send(PROMPTS[0]);
  }, [onScreen, send]);

  // Stops a reply that's streaming out of sight, and writes it again once
  // the demo is back on screen.
  const paused = useRef(null);
  const lastReplyId = lastReply?.id ?? null;
  useEffect(() => {
    if (onScreen) {
      const id = paused.current;
      paused.current = null;
      if (id) void regenerate(id);
    } else if (busy) {
      paused.current = lastReplyId;
      stop();
    }
  }, [onScreen, busy, lastReplyId, regenerate, stop]);

  const ask = text => {
    const question = text.trim();
    if (!question) return;
    setAnnouncing(true);
    paused.current = null;
    if (busy) stop();
    void send(question);
  };

  // Where anything the demo portals goes, such as a code block's copy
  // announcement: inside the shadow root, so it keeps the root's styles.
  const [portalTarget, setPortalTarget] = useState(null);

  return (
    <div ref={wrapperRef}>
      <ShadowPreview extraStyles={DEMO_CSS}>
        <ConfigProvider portalContainer={portalTarget ?? undefined}>
          <DemoWindow
            name="Assistant"
            onNewChat={() => {
              paused.current = null;
              setMessages([]);
            }}
          >
            <DemoThread
              busy={busy}
              turn={messages.filter(message => message.role === 'user').length}
              empty={
                messages.length === 0
                  ? 'Pick a starter prompt, or write your own.'
                  : null
              }
            >
              {messages.map(message => (
                <DemoEntry key={message.id} message={message} />
              ))}
            </DemoThread>
            <DemoStarters prompts={PROMPTS} onPick={ask} />
            <DemoComposer
              value={draft}
              onChange={setDraft}
              busy={busy}
              onStop={() => {
                paused.current = null;
                stop();
              }}
              onSend={() => {
                ask(draft);
                setDraft('');
              }}
            />
          </DemoWindow>
          <div role="status" className="is-sr-only">
            {announcement}
          </div>
        </ConfigProvider>
        <div ref={setPortalTarget} />
      </ShadowPreview>
    </div>
  );
}
