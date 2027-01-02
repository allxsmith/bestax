/** Locks the vault by itself, and remembers why for the lock screen. */
import { useEffect } from 'react';
import { store } from '../vault';
import { emptyNow } from './clipboard';
import { getPrefs } from './prefs';
import { inWords, plural } from './words';

let why = '';

export const whyLocked = () => why;

export async function lockVault(reason = 'You locked it.') {
  why = reason;
  void emptyNow();
  await store.lock();
}

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const CHECK_EVERY = 5 * SECOND;
const HIDDEN_FOR = MINUTE;
/**
 * A page can't see the computer sleep, only that its clock jumped. A hidden
 * tab's timers may run a minute apart, so a jump has to be longer than that.
 */
const ASLEEP = 2 * MINUTE;

export function useAutoLock() {
  useEffect(() => {
    let lastUsed = Date.now();
    let lastCheck = Date.now();
    let hiddenAt = document.hidden ? Date.now() : 0;
    const check = () => {
      const now = Date.now();
      const { lockAfter, locksWhenHidden, locksOnSleep } = getPrefs();
      const jump = now - lastCheck;
      lastCheck = now;
      if (locksOnSleep && jump > ASLEEP)
        void lockVault('Your computer was asleep.');
      else if (locksWhenHidden && hiddenAt && now - hiddenAt >= HIDDEN_FOR)
        void lockVault('You had this tab out of sight for a minute.');
      else if (lockAfter && now - lastUsed >= lockAfter * MINUTE)
        void lockVault(
          lockAfter === 60
            ? 'You were away for an hour.'
            : `You were away for ${inWords(lockAfter)} ${plural(lockAfter, 'minute')}.`
        );
    };
    const onUse = () => {
      // What went by while nobody was here still counts.
      check();
      lastUsed = Date.now();
    };
    const onHide = () => {
      check();
      hiddenAt = document.hidden ? Date.now() : 0;
    };
    const timer = setInterval(check, CHECK_EVERY);
    const uses = ['pointerdown', 'keydown', 'wheel', 'touchmove'] as const;
    uses.forEach(use => window.addEventListener(use, onUse, { passive: true }));
    document.addEventListener('visibilitychange', onHide);
    return () => {
      clearInterval(timer);
      uses.forEach(use => window.removeEventListener(use, onUse));
      document.removeEventListener('visibilitychange', onHide);
    };
  }, []);
}
