// The frame every signed-in page sits in, and what's over all of them: the
// message being written, the commands, the keys, and the line with an Undo.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import {
  AppFrame,
  Container,
  IconButton,
  Section,
  Toast,
  useAppFrame,
} from '@allxsmith/bestax-bulma';
import { mailApi, type Change } from './api';
import { errorMessage } from './blocks/auth-kit';
import { focusIfLost } from './blocks/lost-focus';
import { momentName } from './dates';
import { Commands } from './composites/Commands';
import { Composer } from './composites/Composer';
import { useNarrow } from './composites/media';
import { PhoneBar } from './composites/PhoneBar';
import { Picker } from './composites/Picker';
import { Shortcuts } from './composites/Shortcuts';
import { SideNav } from './composites/SideNav';
import { AppContext, type App, type Question } from './composites/useApp';
import { useAway } from './composites/useAway';
import { useKept } from './composites/useKept';
import { useMail } from './composites/useMail';
import { useShortcuts } from './composites/useShortcuts';
import { onOtherTab } from './tabs';

interface Word {
  id: number;
  text: string;
  isBad?: boolean;
  undo?: string;
}

/** Docked over the page's corner, where it can be shrunk or made bigger. */
function Docked({ id, onClose }: { id: string; onClose: () => void }) {
  const [size, setSize] = useState<'small' | 'normal' | 'large'>('normal');
  const flip = (to: 'small' | 'large') => setSize(size === to ? 'normal' : to);
  return (
    <div
      role="dialog"
      aria-label="New message"
      className={`docked is-${size}-dock`}
    >
      <Composer
        id={id}
        onClose={onClose}
        onSent={onClose}
        closesOnEscape
        actions={
          <>
            <IconButton
              icon={size === 'small' ? 'window-maximize' : 'minus'}
              color="text"
              aria-label={size === 'small' ? 'Bring it back up' : 'Shrink'}
              onClick={() => flip('small')}
            />
            <IconButton
              icon={size === 'large' ? 'compress' : 'expand'}
              color="text"
              aria-label={
                size === 'large' ? 'Back to its corner' : 'Fill the window'
              }
              onClick={() => flip('large')}
            />
          </>
        }
      />
    </div>
  );
}

export function AppLayout() {
  const { refresh } = useMail();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const isNarrow = useNarrow();
  const kept = useKept();
  const [word, setWord] = useState<Word>();
  const [asked, setAsked] = useState<{
    question: Question;
    ids: string[];
  } | null>(null);
  const [hasKeys, setKeys] = useState(false);

  const say = useCallback(
    (text: string, more?: Partial<Word>) =>
      setWord(last => ({ id: (last?.id ?? 0) + 1, text, ...more })),
    []
  );
  useEffect(() => onOtherTab(() => void refresh()), [refresh]);
  const send = useCallback<App['send']>(
    async (call, words) => {
      try {
        await call();
        await refresh();
        const text = typeof words === 'function' ? words() : words;
        if (text) say(text);
        return true;
      } catch (error) {
        say(errorMessage(error), { isBad: true });
        return false;
      }
    },
    [refresh, say]
  );
  // The last change that can be undone, which Z knows after its line is gone.
  const undoRef = useRef('');
  const isUndoingRef = useRef(false);
  const act = useCallback<App['act']>(
    async (ids: string[], change: Change, words?: string) => {
      try {
        const { undo } = await mailApi.change(ids, change);
        await refresh();
        if (words) {
          undoRef.current = undo;
          say(words, { undo });
        }
        return true;
      } catch (error) {
        say(errorMessage(error), { isBad: true });
        return false;
      }
    },
    [refresh, say]
  );
  const undo = useCallback(() => {
    const last = undoRef.current;
    if (!last || isUndoingRef.current) return;
    isUndoingRef.current = true;
    void send(() => mailApi.undo(last), 'Undone').then(isUndone => {
      isUndoingRef.current = false;
      // One that failed can be tried again, and a newer change keeps its own.
      if (isUndone && undoRef.current === last) undoRef.current = '';
    });
  }, [send]);

  // Your time away starting or ending while a page is open.
  const { now, awayOf } = useAway();
  const mine = awayOf('me');
  const wasRef = useRef(mine);
  useEffect(() => {
    const was = wasRef.current;
    wasRef.current = mine;
    if (mine?.isNow && was && !was.isNow && was.from === mine.from)
      say(`You’re away now, until ${momentName(mine.to)}`);
    else if (!mine && was && was.to <= now)
      say('Your time away is over, and rules give you mail again');
  }, [mine, now, say]);

  // ---- the message being written, which the address names, so Back closes it
  const params = new URLSearchParams(search);
  const composing = params.get('compose');
  const openerRef = useRef<Element | null>(null);
  const write = useCallback(
    (draft?: string, pressed?: Element) => {
      // Safari doesn't focus a button that's clicked, so it's handed over.
      openerRef.current = pressed ?? document.activeElement;
      const next = new URLSearchParams(window.location.search);
      next.set('compose', draft ?? crypto.randomUUID().slice(0, 8));
      void navigate({ search: next.toString() }, { preventScrollReset: true });
    },
    [navigate]
  );
  const stopWriting = useCallback(() => {
    const next = new URLSearchParams(window.location.search);
    next.delete('compose');
    void navigate(
      { search: next.toString() },
      { replace: true, preventScrollReset: true }
    );
  }, [navigate]);
  // Focus goes back to what opened it, or to the button that writes another,
  // unless the page that came next has it.
  const wasComposingRef = useRef(composing);
  useEffect(() => {
    if (wasComposingRef.current && !composing) {
      const button =
        document.getElementById('new-message-phone') ??
        document.getElementById('new-message');
      const opener = openerRef.current as HTMLElement | null;
      // With nothing useful focused, C is pressed on the body or the main, which
      // only code can focus and so is no place to go back to.
      const hasOpener = opener?.isConnected && opener.tabIndex >= 0;
      focusIfLost(hasOpener ? opener : button);
    }
    wasComposingRef.current = composing;
  }, [composing]);

  const ask = useCallback(
    (question: Question, ids: string[]) => setAsked({ question, ids }),
    []
  );
  const app = useMemo<App>(
    () => ({ act, send, undo, ask, write }),
    [act, send, undo, ask, write]
  );

  useShortcuts({
    c: () => write(),
    z: undo,
    '/': () => navigate(kept('/app/search')),
    '?': () => setKeys(true),
    'g i': () => navigate(kept('/app/inbox')),
  });

  // The kit's account pages have no bar or padding of their own.
  const isAccount = pathname.startsWith('/app/account');
  return (
    <AppContext value={app}>
      <AppFrame>
        <AppFrame.Nav aria-label="Mailboxes">
          <SideNav onShortcuts={() => setKeys(true)} />
        </AppFrame.Nav>
        <AppFrame.Main>
          {isNarrow && composing ? (
            <div className="screen">
              <Composer
                key={composing}
                id={composing}
                titleAs="h1"
                onClose={stopWriting}
                onSent={stopWriting}
              />
            </div>
          ) : isAccount ? (
            <>
              <NarrowBar />
              <Section p="5">
                <Container>
                  <Outlet />
                </Container>
              </Section>
            </>
          ) : (
            <Outlet />
          )}
        </AppFrame.Main>
      </AppFrame>
      {!isNarrow && composing && (
        <Docked key={composing} id={composing} onClose={stopWriting} />
      )}
      <Picker asked={asked} onClose={() => setAsked(null)} />
      <Shortcuts open={hasKeys} onClose={() => setKeys(false)} />
      <Commands onShortcuts={() => setKeys(true)} />
      {word && (
        <Toast
          key={word.id}
          message={word.text}
          type={word.isBad ? 'danger' : 'default'}
          position="bottom-left"
          duration={8000}
          pauseOnHover
          closable
          actionText={word.undo ? 'Undo' : undefined}
          onAction={undo}
          onClose={() =>
            setWord(now => (now?.id === word.id ? undefined : now))
          }
        />
      )}
    </AppContext>
  );
}

/** The bar with the menu, wherever the column is a drawer. */
function NarrowBar() {
  return useAppFrame()?.isDrawer ? <PhoneBar title="Account" /> : null;
}
