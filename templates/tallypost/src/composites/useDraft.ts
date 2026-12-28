import { useCallback, useEffect, useRef, useState } from 'react';
import { mailApi, type DraftFields } from '../api';
import { errorMessage } from '../blocks/auth-kit';
import type { Draft, Status } from '../data/seed';
import { useMail } from './useMail';

const WAIT = 500;
const isBlank = (d: DraftFields) =>
  !d.text.trim() &&
  !d.files.length &&
  // A reply's address and subject come with it, so they aren't work to keep.
  (Boolean(d.conversation) ||
    (!d.subject.trim() && !d.to.length && !d.cc.length));

/**
 * What's written and not saved yet, by draft. A box drawn again before the save
 * lands starts from it, and one whose save failed keeps it.
 */
const unsaved = new Map<string, DraftFields>();

/**
 * The last call for each draft. One waits for the one before it, whichever box
 * made it, so an older save never lands on a newer one.
 */
const lines = new Map<string, Promise<boolean>>();

/**
 * A message being written, saved half a second after the last change and as
 * the box closes. One with nothing in it isn't kept.
 */
export function useDraft(id: string, empty: DraftFields, kept?: Draft) {
  const { refresh } = useMail();
  const [fields, setFields] = useState<DraftFields>(
    unsaved.get(id) ?? kept ?? empty
  );
  const [savedAt, setSavedAt] = useState(kept?.savedAt);
  const [problem, setProblem] = useState('');
  const latestRef = useRef(fields);
  // A box drawn again after a save that failed still has it to do.
  const isDirtyRef = useRef(unsaved.has(id));
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const isSendingRef = useRef(false);
  const refreshRef = useRef(refresh);
  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);

  const save = useCallback(() => {
    clearTimeout(timerRef.current);
    const before = lines.get(id) ?? Promise.resolve(true);
    if (!isDirtyRef.current) return before;
    isDirtyRef.current = false;
    const now = latestRef.current;
    const line = before.then(async () => {
      try {
        if (isBlank(now)) {
          await mailApi.dropDraft(id);
          setSavedAt(undefined);
        } else setSavedAt((await mailApi.saveDraft(id, now)).savedAt);
        if (unsaved.get(id) === now) unsaved.delete(id);
        setProblem('');
        await refreshRef.current();
        return true;
      } catch (error) {
        setProblem(errorMessage(error));
        return false;
      }
    });
    lines.set(id, line);
    return line;
  }, [id]);

  const change = (part: Partial<DraftFields>) => {
    // What's going out is settled, so nothing typed now is lost with it.
    if (isSendingRef.current) return;
    latestRef.current = { ...latestRef.current, ...part };
    isDirtyRef.current = true;
    unsaved.set(id, latestRef.current);
    setFields(latestRef.current);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => void save(), WAIT);
  };

  useEffect(() => {
    if (isDirtyRef.current)
      timerRef.current = setTimeout(() => void save(), WAIT);
    return () => {
      clearTimeout(timerRef.current);
      void save();
    };
  }, [save]);

  /** Empties it and forgets what was kept. */
  const clear = async () => {
    clearTimeout(timerRef.current);
    isDirtyRef.current = false;
    unsaved.delete(id);
    latestRef.current = empty;
    setFields(empty);
    setSavedAt(undefined);
    await lines.get(id);
    await mailApi.dropDraft(id);
    await refresh();
  };

  /** Throws what went wrong, with the draft still kept. */
  const send = async (then?: Status) => {
    isDirtyRef.current = true;
    isSendingRef.current = true;
    try {
      // Only what's saved goes out, so a save that failed stops it here.
      if (!(await save()))
        throw new Error('Your last changes didn’t save, so it wasn’t sent.');
      const sent = await mailApi.send(id, then);
      latestRef.current = empty;
      setFields(empty);
      setSavedAt(undefined);
      return sent.conversation;
    } finally {
      isSendingRef.current = false;
      await refresh();
    }
  };

  return { fields, change, clear, send, savedAt, problem };
}
