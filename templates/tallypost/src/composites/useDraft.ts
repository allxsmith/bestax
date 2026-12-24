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
 * A message being written, saved half a second after the last change and as
 * the box closes. One with nothing in it isn't kept.
 */
export function useDraft(id: string, empty: DraftFields, kept?: Draft) {
  const { refresh } = useMail();
  const [fields, setFields] = useState<DraftFields>(kept ?? empty);
  const [savedAt, setSavedAt] = useState(kept?.savedAt);
  const [problem, setProblem] = useState('');
  const latestRef = useRef(fields);
  const isDirtyRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  // One call at a time, so an older save never lands on a newer one.
  const lineRef = useRef<Promise<void>>(Promise.resolve());
  const refreshRef = useRef(refresh);
  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);

  const save = useCallback(() => {
    clearTimeout(timerRef.current);
    if (!isDirtyRef.current) return lineRef.current;
    isDirtyRef.current = false;
    const now = latestRef.current;
    lineRef.current = lineRef.current.then(async () => {
      try {
        if (isBlank(now)) {
          await mailApi.dropDraft(id);
          setSavedAt(undefined);
        } else setSavedAt((await mailApi.saveDraft(id, now)).savedAt);
        setProblem('');
        await refreshRef.current();
      } catch (error) {
        setProblem(errorMessage(error));
      }
    });
    return lineRef.current;
  }, [id]);

  const change = (part: Partial<DraftFields>) => {
    latestRef.current = { ...latestRef.current, ...part };
    isDirtyRef.current = true;
    setFields(latestRef.current);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => void save(), WAIT);
  };

  useEffect(() => () => void save(), [save]);

  /** Empties it and forgets what was kept. */
  const clear = async () => {
    clearTimeout(timerRef.current);
    isDirtyRef.current = false;
    latestRef.current = empty;
    setFields(empty);
    setSavedAt(undefined);
    await lineRef.current;
    await mailApi.dropDraft(id);
    await refresh();
  };

  /** Throws what went wrong, with the draft still kept. */
  const send = async (then?: Status) => {
    isDirtyRef.current = true;
    await save();
    try {
      const sent = await mailApi.send(id, then);
      latestRef.current = empty;
      setFields(empty);
      setSavedAt(undefined);
      return sent.conversation;
    } finally {
      await refresh();
    }
  };

  return { fields, change, clear, send, savedAt, problem };
}
