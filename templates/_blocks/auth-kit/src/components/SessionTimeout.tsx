import { useEffect, useRef, useState } from 'react';
import { Form, useNavigation, useSubmit } from 'react-router';
import { Button, Progress } from '@allxsmith/bestax-bulma';
import { withFolder, withoutFolder } from '../address.ts';
import { authApi, type IdleLeft } from '../api/auth.ts';
import { signedOutUrl, useSession, type EndedBy } from '../session.ts';
import { AccountDialog, DialogActions } from './AccountDialog.tsx';

// The idle timeout, on the page's side. The API ends a session left with no
// activity for its limit, and says how long is left. A minute before the end
// the page warns, with a countdown, and at the end it signs out to the
// sign-in page, which says why and comes back here after. Before it warns it
// asks the API how long is really left, so a navigation, or the account in
// use in another tab, puts the warning off. Keys, clicks and scrolls on a
// page that sends no request reach the API too, at most once a minute.
// authRoot puts it beside every page, and with no limit (an idleMs of null
// from the API) it does nothing.

const WARN_MS = 60 * 1000;
const TELL_EVERY_MS = 60 * 1000;
// What counts as someone using the page.
const ACTIVITY = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
// How soon to ask again when the API doesn't answer, and how long past the
// warning's end an answer may take before the page signs out without it.
const RETRY_MS = 15 * 1000;
const ANSWER_WITHIN_MS = 5 * 1000;
// How long a sign-out may take before the browser loads the sign-in page
// itself.
const SIGN_OUT_WITHIN_MS = 5 * 1000;

interface Warning {
  endsAt: number;
  shownAt: number;
  // The whole warning, for the bar.
  ofMs: number;
}

export function SessionTimeout() {
  const session = useSession();
  const userId = session?.user.id;
  const limited = (session?.session.idleMs ?? null) !== null;
  const submit = useSubmit();
  const [warning, setWarning] = useState<Warning | null>(null);
  // A sign-out someone asked for is under way. The API ends the session
  // before it answers, so what it says is left means nothing meanwhile.
  const navigation = useNavigation();
  const signingOut =
    navigation.state !== 'idle' && navigation.formAction === '/sign-out';
  const signingOutRef = useRef(false);
  useEffect(() => {
    signingOutRef.current = signingOut;
  }, [signingOut]);
  // "Stay signed in", which the timer below hands out.
  const onStayRef = useRef(() => {});

  useEffect(() => {
    if (!userId || !limited) return undefined;
    // The whole limit, as the API last gave it, and when it last heard of
    // activity from here: the navigation that loaded the session was some.
    let limitMs = 0;
    let toldAt = Date.now();
    let warned = false;
    let warningEndsAt = 0;
    // "Stay signed in" was pressed while the countdown ran, and the API
    // hasn't taken it yet.
    let stayed = false;
    let over = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let telling: ReturnType<typeof setTimeout> | undefined;
    let cutoff: ReturnType<typeof setTimeout> | undefined;
    let leaving: ReturnType<typeof setTimeout> | undefined;
    // Requests, numbered, so an answer that comes back after a newer one's
    // (a slow "how long is left" after a keep-alive) changes nothing.
    let asked = 0;
    let heardUpTo = 0;
    // A short limit (a template's own) scales both down.
    const warnMs = () => Math.min(WARN_MS, limitMs / 2);
    const tellEvery = () => Math.min(TELL_EVERY_MS, limitMs / 4);
    const at = (when: number, run: () => void) => {
      clearTimeout(timer);
      timer = setTimeout(run, Math.max(0, when - Date.now()));
    };
    const quiet = () => {
      warned = false;
      stayed = false;
      clearTimeout(cutoff);
      setWarning(null);
    };
    // Signs out, back to this page after signing in, and with the sign-in
    // page saying why when the session went idle or the account was taken off
    // the team. Someone who pressed "Stay signed in" wasn't away, so it
    // doesn't tell them they were.
    const signOut = (endedBy?: EndedBy) => {
      const why = endedBy === 'idle' && stayed ? undefined : endedBy;
      over = true;
      clearTimeout(timer);
      clearTimeout(telling);
      quiet();
      const next = withoutFolder(location.pathname) + location.search;
      void submit(
        { reason: why ?? 'ended', next },
        { method: 'post', action: '/sign-out' }
      );
      // A sign-out that never finishes (a request that hangs) still takes
      // the page away: the browser loads the sign-in page itself. Signing
      // out ends this effect, which stops it first.
      leaving = setTimeout(
        () => location.assign(withFolder(signedOutUrl(next, why))),
        SIGN_OUT_WITHIN_MS
      );
    };
    // While a sign-out is under way, asks again in a while, for one that
    // fails. One that never finishes still ends with the warning's cutoff.
    const later = () => {
      if (signingOutRef.current) at(Date.now() + RETRY_MS, check);
      return signingOutRef.current;
    };
    // What the API says is left decides: wait, warn, or sign out.
    const heard = ({ idleMs, timedOut, removed }: IdleLeft, told: boolean) => {
      if (over || later()) return;
      if (idleMs === null) {
        clearTimeout(timer);
        quiet();
        return;
      }
      if (idleMs <= 0)
        return signOut(removed ? 'removed' : timedOut ? 'idle' : undefined);
      const now = Date.now();
      if (told || !limitMs) limitMs = idleMs;
      const endsAt = now + idleMs;
      if (idleMs > warnMs()) {
        quiet();
        at(endsAt - warnMs(), check);
        return;
      }
      warned = true;
      warningEndsAt = endsAt;
      setWarning({ endsAt, shownAt: now, ofMs: warnMs() });
      at(endsAt, check);
      // A request that never answers still lets the warning end.
      clearTimeout(cutoff);
      cutoff = setTimeout(
        () => signOut('idle'),
        endsAt + ANSWER_WITHIN_MS - Date.now()
      );
    };
    const ask = (load: () => Promise<IdleLeft>, told: boolean) => {
      const number = (asked += 1);
      return load().then(
        answer => {
          if (number < heardUpTo) return;
          heardUpTo = number;
          heard(answer, told);
        },
        () => {
          if (over || number < heardUpTo || later()) return;
          // With the API out of reach, the warning still ends on time: the
          // session is over there by then anyway.
          if (warned && Date.now() >= warningEndsAt) return signOut('idle');
          const retry = Date.now() + RETRY_MS;
          at(warned ? Math.min(retry, warningEndsAt) : retry, check);
        }
      );
    };
    const tell = () => {
      clearTimeout(telling);
      telling = undefined;
      toldAt = Date.now();
      return ask(authApi.keepAlive, true);
    };
    // Activity the API hasn't heard of yet goes first, so a warning only
    // shows once nobody has used the page for a while.
    const check = () =>
      telling !== undefined && !warned ? tell() : ask(authApi.idleLeft, false);
    // While the warning shows, only its buttons answer it.
    const used = () => {
      if (warned || over || telling !== undefined) return;
      telling = setTimeout(
        tell,
        Math.max(0, toldAt + tellEvery() - Date.now())
      );
    };
    // A tab in the background may have missed its time: ask again on
    // coming back.
    const shown = () => {
      if (document.visibilityState === 'visible' && !over) void check();
    };
    onStayRef.current = () => {
      stayed ||= Date.now() < warningEndsAt;
      void tell();
    };
    const listening = { capture: true, passive: true };
    for (const type of ACTIVITY) addEventListener(type, used, listening);
    document.addEventListener('visibilitychange', shown);
    void check();
    return () => {
      over = true;
      clearTimeout(timer);
      clearTimeout(telling);
      clearTimeout(cutoff);
      clearTimeout(leaving);
      for (const type of ACTIVITY)
        removeEventListener(type, used, { capture: true });
      document.removeEventListener('visibilitychange', shown);
      setWarning(null);
    };
  }, [userId, limited, submit]);

  if (!warning) return null;
  return (
    <TimeoutWarning warning={warning} onStay={() => onStayRef.current()} />
  );
}

// Still there? The countdown, a bar of the time left, and the two ways out.
function TimeoutWarning({
  warning,
  onStay,
}: {
  warning: Warning;
  onStay: () => void;
}) {
  const [now, setNow] = useState(warning.shownAt);
  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(tick);
  }, []);
  const left = Math.max(0, warning.endsAt - Math.max(now, warning.shownAt));
  const seconds = Math.ceil(left / 1000);
  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  // Staying is what most people want, so it takes the focus, after the
  // dialog's own, whose effect runs first: Enter keeps them signed in.
  const stayRef = useRef<HTMLButtonElement>(null);
  useEffect(() => stayRef.current?.focus(), []);
  return (
    <AccountDialog
      icon="stopwatch"
      tone="warning"
      title="Still there?"
      role="alertdialog"
      intro={`You'll be signed out in ${clock} to keep your account safe.`}
      footer={
        <DialogActions>
          <Form method="post" action="/sign-out">
            <Button type="submit">Sign out now</Button>
          </Form>
          <Button ref={stayRef} type="button" color="primary" onClick={onStay}>
            Stay signed in
          </Button>
        </DialogActions>
      }
    >
      <Progress
        value={Math.min(seconds, Math.round(warning.ofMs / 1000))}
        max={Math.round(warning.ofMs / 1000)}
        color="primary"
        size="small"
        aria-label="Time left"
        data-testid="time-left"
      />
    </AccountDialog>
  );
}
