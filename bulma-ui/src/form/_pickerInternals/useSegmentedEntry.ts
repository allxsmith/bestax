import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { flushSync } from 'react-dom';
import { useClientLayoutEffect } from '../../helpers/useClientLayoutEffect';
import { getActiveElementInTree } from '../../helpers/shadowDom';
import { useLatestRef } from '../../helpers/useLatestRef';
import { DateFormatOption } from './formatters';
import { isSameDay, isWithin, makeDate } from './dateUtils';
import {
  buildSegmentMap,
  incrementSegmentValue,
  setSegmentValue,
  setAmPm,
  segmentIndexAtCaret,
  SegmentKind,
  SegmentMap,
} from './segmentMap';

/**
 * Single-character literals that, when typed, jump the caret to the next
 * editable segment — the slash / colon / dash / dot / space separators that
 * appear between date and time tokens. Lets a user type `12/25/2026` or
 * `13:45` straight through, skipping over the format's punctuation.
 */
const SEPARATOR_RE = /[/:\-.\s]/;

export interface UseSegmentedEntryParams {
  /** Resolved format actually used to render (the host's default format). */
  format: DateFormatOption;
  /**
   * Segment kinds the caret never stops on: they still render, but arrows,
   * digits and separators pass over them. A month picker skips `'day'` so a
   * format such as `'YYYY-MM-DD'` edits only the year and month. Must be
   * referentially stable. A format left with no editable segment falls back
   * to free-form entry.
   */
  skipKinds?: readonly SegmentKind[];
  /**
   * The letter a quarter picker writes its quarters with, which makes the
   * format's `Q` the quarter segment.
   */
  quarter?: string;
  /** Current canonical value (controlled or internal). */
  value: Date | null;
  /**
   * Commit a new Date through the host's onChange / internal pipeline. Where
   * there's an `otherEnd`, it returns the one it left the range with, and
   * brings back `endBefore`, one the entry had cleared.
   */
  commitValue: (
    next: Date | null,
    endBefore?: Date | null
  ) => Date | null | void;
  /**
   * The other end of the range this field is one end of, where a change of
   * this one can clear it.
   */
  otherEnd?: Date | null;
  /** Whether a range of this end from `from` to `otherEnd` can be. */
  closesRange?: (from: Date, otherEnd: Date) => boolean;
  /** Host formatter: formatDate | formatTime | formatDateTime. */
  formatFn: (
    d: Date,
    fmt: DateFormatOption | undefined,
    locale?: string
  ) => string;
  /** Host parser used by the free-form fallback (parseDate / parseTime / custom). */
  tryParse: (s: string) => Date | null;
  /** Host's displayed-text state and setter (the hook drives it during edits). */
  text: string;
  setText: (s: string) => void;
  /**
   * Seed for an empty value when the user starts typing: Time → today at noon,
   * Date → today at 00:00, DateTime → now. Should be referentially stable.
   */
  makeBaseDate: () => Date;
  locale?: string;
  min?: Date;
  max?: Date;
  /**
   * Host-supplied blocking predicate (composed from shouldDisableDate /
   * unselectableDates / unselectableTimes). Checked alongside min/max on
   * every manual-entry commit; return true to reject the candidate value.
   */
  isBlocked?: (d: Date) => boolean;
  /**
   * Rejects a candidate only while the digits typed into its segment leave
   * it unfinished, such as the first digits of a year. The digit stays in
   * the segment and the next one tries again, so a value passing through a
   * candidate it can't commit on the way to one it can costs nothing. A
   * finished segment, an arrow step and parsed text answer to `isBlocked`
   * alone.
   */
  isUnfinishedBlocked?: (d: Date) => boolean;
  disabled?: boolean;
  readOnly?: boolean;
  /** Allow segmented typing. When false, segment mode never engages. */
  editable?: boolean;
  /** Whether a popover exists; gates open-on-focus / click / Alt+ArrowDown. */
  popover?: boolean;
  openOnFocus?: boolean;
  closeOnSelect?: boolean;
  isOpen: boolean;
  /**
   * The host's open-state setter. The hook asks it to open on focus, click
   * or Alt+ArrowDown, but not on the focus the popover's focus trap hands
   * back to the input as it closes, which is not the user arriving.
   */
  setOpen: (next: boolean) => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
  containerRef: React.RefObject<HTMLElement | null>;
  onFocus?: React.FocusEventHandler<HTMLInputElement>;
  onClick?: React.MouseEventHandler<HTMLInputElement>;
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
  onBlur?: React.FocusEventHandler<HTMLInputElement>;
}

export interface UseSegmentedEntryResult {
  segmentMap: SegmentMap | null;
  activeSegmentIdx: number | null;
  /** True when segment typing is available (map + editable + not disabled/readOnly). */
  segmentEditable: boolean;
  /** True when a segment is actively selected. */
  inSegmentMode: boolean;
  /**
   * Call it as focus leaves the picker as a whole. Focus that went from the
   * input to another part inside the picker can leave the text as typed, and this
   * settles it. Unlike a blur straight out of the input, it doesn't hand the
   * owner text it was already handed and hasn't been typed over since.
   */
  leave: () => void;
  /**
   * Forgets the digits typed toward the segment under way. For a host whose
   * form was reset and that put the text back itself.
   */
  dropTyped: () => void;
  /**
   * Empties the picker as the clear button does: focuses the field without
   * opening or seeding it, runs `commit`, and closes the popover.
   */
  clearWith: (commit: () => void) => void;
  /**
   * Runs `leaveField`. Until the owner's answer to it has rendered, focus
   * leaving this field drops what was typed there rather than committing it,
   * and the text then follows the value. For the other field of a range as
   * the clear button moves focus out of it.
   */
  discardOn: (leaveField: () => void) => void;
  /** Spread onto the combobox `<input>`. */
  inputHandlers: {
    onChange: React.ChangeEventHandler<HTMLInputElement>;
    onFocus: React.FocusEventHandler<HTMLInputElement>;
    onClick: React.MouseEventHandler<HTMLInputElement>;
    onKeyDown: React.KeyboardEventHandler<HTMLInputElement>;
    onBlur: React.FocusEventHandler<HTMLInputElement>;
    onPaste: React.ClipboardEventHandler<HTMLInputElement>;
  };
}

/**
 * Segmented manual keyboard entry for a date / time picker input. Computes a
 * segment map from the token format, tracks the active segment, and returns
 * the full set of `<input>` event handlers — segment-mutating keys (arrows,
 * digits, AM/PM, separators) are handled here, while popover open/close and
 * free-form parse-on-blur/Enter are driven through the host-supplied
 * `setOpen` / `tryParse` / `commitValue` callbacks. When the format is an
 * `Intl` options object or contains variable-width tokens, the segment map is
 * null and the input transparently falls back to free-form text entry.
 * A whole value the browser writes, from a paste or autofill, commits at
 * once when `tryParse` reads it, in segment mode or into a field without
 * focus.
 */
export function useSegmentedEntry(
  params: UseSegmentedEntryParams
): UseSegmentedEntryResult {
  const {
    format,
    skipKinds,
    quarter,
    value,
    commitValue,
    otherEnd,
    closesRange,
    formatFn,
    tryParse,
    text,
    setText,
    makeBaseDate,
    locale,
    min,
    max,
    isBlocked,
    isUnfinishedBlocked,
    disabled,
    readOnly,
    editable = true,
    popover = true,
    openOnFocus = true,
    closeOnSelect = false,
    isOpen,
    setOpen,
    inputRef,
    containerRef,
    onFocus,
    onClick,
    onKeyDown,
    onBlur,
  } = params;

  const segmentMap: SegmentMap | null = useMemo(() => {
    const map =
      typeof format === 'string' ? buildSegmentMap(format, quarter) : null;
    if (!map || !skipKinds) return map;
    const editable = map.editable.filter(
      i => !skipKinds.includes(map.segments[i].kind)
    );
    return editable.length > 0 ? { ...map, editable } : null;
  }, [format, skipKinds, quarter]);
  const [activeSegmentIdx, setActiveSegmentIdx] = useState<number | null>(null);
  // Buffer of digits typed within the current segment, cleared on segment
  // change. Kept in a ref because key handlers read+update synchronously
  // within the same event tick.
  const typedDigitsRef = useRef<string>('');
  // True immediately after a full segment auto-advances, so typing the
  // literal separator right behind it doesn't skip the next segment (#3157).
  const justAutoAdvancedRef = useRef(false);
  // The day last typed, and the date it was committed as, which a short month
  // clamps. A month or year typed next clamps the typed day afresh, so a 29th
  // of February typed before its leap year is still the 29th (#3094). It
  // holds only while the picker is on that date, or on the one the month or
  // year was typed `from`, where an owner turned that down, as it may a year
  // not finished yet. An arrow step, a whole value, a form reset or leaving
  // the field forgets it.
  const typedDayRef = useRef<{ day: number; on: Date; from?: Date } | null>(
    null
  );
  // The entry under way: one run of typing, from the first digit through the
  // segments after it (#3310). A part the picker refuses is `held`, unseen,
  // as the date it makes with the parts not typed yet, which are still the
  // value's. The next segment builds on it, so the rest of the entry can make
  // it a date the picker takes. `from` is the value before the entry, and
  // `commits` is set while a change of the value is the entry's own. `sent` is
  // the text of its last commit. In a range, `endBefore` is the other end from
  // before it and `endLeft` the one its last commit left.
  const entryRef = useRef<{
    from: Date | null;
    held: Date | null;
    commits: boolean;
    sent: string | null;
    endBefore: Date | null | undefined;
    endLeft: Date | null | void;
  } | null>(null);
  // Anything but typing on ends the entry, so a part nobody sees can't land
  // in a later one.
  const endEntry = useCallback(() => {
    if (entryRef.current?.held) typedDayRef.current = null;
    entryRef.current = null;
  }, []);
  // A value the entry didn't commit ends it. The owner's answer to a commit
  // renders with the text the commit wrote, so a change after that is not the
  // entry's, unless it reads as that text.
  const valueTime = value?.getTime();
  const seenTimeRef = useRef(valueTime);
  useClientLayoutEffect(() => {
    if (seenTimeRef.current !== valueTime && !entryRef.current?.commits) {
      const shown = value && formatFn(value, format, locale);
      if (!shown || shown !== entryRef.current?.sent) endEntry();
    }
    seenTimeRef.current = valueTime;
    if (entryRef.current) entryRef.current.commits = false;
  }, [value, valueTime, text, formatFn, format, locale, endEntry]);
  // An end that isn't the one the entry left is the owner's: that's the one a
  // refused entry brings back, or none where the owner cleared it or set one
  // the start that comes back can't have.
  const otherTime = otherEnd?.getTime();
  useClientLayoutEffect(() => {
    const entry = entryRef.current;
    if (entry && (entry.endLeft || null)?.getTime() !== otherTime) {
      const { from } = entry;
      const closes =
        !otherEnd || !from || !closesRange || closesRange(from, otherEnd);
      entry.endBefore = closes ? otherEnd : null;
      entry.endLeft = otherEnd;
    }
    // Only a change of the end is news, not a new Date for the same one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otherTime]);
  // The text focus seeded an empty picker with, until the user edits it or
  // leaves.
  const seedRef = useRef<string | null>(null);
  // The text last handed to the owner as a change, by a segment edit, a
  // fill or Enter, until the user types over it.
  const submittedRef = useRef<string | null>(null);

  // Whether the text is still what the picker put there, so nothing in it was
  // typed: the value's display, or an empty picker's seed until an edit drops
  // it. Against a value it compares text alone, so typing that ends back on
  // the display counts as untouched.
  const isUntouched = useCallback(
    (s: string) =>
      value
        ? s === formatFn(value, format, locale)
        : seedRef.current !== null && s === seedRef.current,
    [value, formatFn, format, locale]
  );

  // A seed the popover never turned into a value closes with it, wherever
  // focus goes, so a dismissed empty field stays empty.
  //
  // As the popover closes, its focus trap hands focus back to the input. That
  // focus is not the user arriving: it must not open the popover again under
  // `openOnFocus`, or seed an empty picker. `closingRef` is set in the layout
  // phase of the commit that closes it and cleared by that commit's effects,
  // and React runs a commit's effect cleanups, the trap's among them, before
  // any of its effects, so a focus in between is the one handed back.
  const closingRef = useRef(false);
  const wasOpenRef = useRef(isOpen);
  useClientLayoutEffect(() => {
    if (wasOpenRef.current && !isOpen) {
      closingRef.current = true;
      if (!value && isUntouched(text)) setText('');
      seedRef.current = null;
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, value, isUntouched, text, setText]);
  useEffect(() => {
    closingRef.current = false;
  }, [isOpen]);

  // Segment mode is unavailable for disabled / read-only / non-editable
  // pickers and for Intl-options / variable-width formats (segmentMap null).
  const segmentEditable = !!segmentMap && !!editable && !disabled && !readOnly;

  // The Date we edit: the one the entry under way holds, the value, or a base
  // when the user starts without either.
  const segmentBaseDate = useCallback(
    (): Date => entryRef.current?.held ?? value ?? makeBaseDate(),
    [value, makeBaseDate]
  );

  // Single gate for every manual-entry commit: min/max bounds plus the
  // host's blocking predicate.
  const isAllowed = useCallback(
    (d: Date) => isWithin(d, min, max) && !isBlocked?.(d),
    [min, max, isBlocked]
  );

  // Apply a segment-driven date update: commit through the host pipeline (so
  // onChange / controlled mode keep working) and re-render the text so the
  // active selection range stays valid. Returns whether the date was allowed.
  const applyDateFromSegment = useCallback(
    (next: Date): boolean => {
      if (!isAllowed(next)) return false;
      const endLeft = commitValue(next);
      const shown = formatFn(next, format, locale);
      if (entryRef.current) {
        entryRef.current.endLeft = endLeft;
        entryRef.current.sent = shown;
      }
      submittedRef.current = shown;
      setText(shown);
      return true;
    },
    [commitValue, isAllowed, formatFn, format, locale, setText]
  );

  // Commits a typed part, or holds it where the picker refuses it. Where the
  // `last` part leaves the entry refused, the value from before it comes
  // back, committed only if an earlier part had replaced it. Returns whether
  // the date was committed or held.
  const applyTyped = useCallback(
    (next: Date, last: boolean): boolean => {
      const entry = (entryRef.current ??= {
        from: value,
        held: null,
        commits: false,
        sent: null,
        endBefore: otherEnd,
        endLeft: otherEnd,
      });
      if (isAllowed(next)) {
        entry.held = null;
        // Without new text, a commit the owner refuses renders nothing, and
        // the mark would stay for a later change.
        entry.commits =
          next.getTime() !== valueTime &&
          formatFn(next, format, locale) !== text;
        applyDateFromSegment(next);
        if (last) entryRef.current = null;
        return true;
      }
      if (!last) {
        entry.held = next;
        return true;
      }
      endEntry();
      typedDayRef.current = null;
      const lostEnd = !!entry.endBefore && !otherEnd;
      if (entry.from?.getTime() !== valueTime || lostEnd) {
        const shown = entry.from ? formatFn(entry.from, format, locale) : '';
        submittedRef.current = shown;
        setText(shown);
        commitValue(entry.from, entry.endBefore);
      }
      return false;
    },
    [
      value,
      otherEnd,
      valueTime,
      isAllowed,
      applyDateFromSegment,
      endEntry,
      formatFn,
      format,
      locale,
      text,
      setText,
      commitValue,
    ]
  );

  // After every segment-driven change, restore the system selection on the
  // active segment's char range. A layout effect runs synchronously before
  // paint so the user never sees a stray caret position. We deliberately do
  // NOT gate on document.activeElement: when openOnFocus is true the focus
  // trap moves focus into the popover, but setSelectionRange on an unfocused
  // input is well-defined and the selection becomes visible on refocus.
  useClientLayoutEffect(() => {
    if (activeSegmentIdx === null || !segmentMap || !inputRef.current) return;
    const seg = segmentMap.segments[activeSegmentIdx];
    if (!seg) return;
    try {
      inputRef.current.setSelectionRange(seg.start, seg.end);
    } catch {
      // Some read-only inputs reject setSelectionRange; harmless.
    }
  }, [activeSegmentIdx, segmentMap, text, inputRef]);

  const moveSegment = useCallback(
    (delta: 1 | -1) => {
      if (!segmentMap || activeSegmentIdx === null) return;
      const pos = segmentMap.editable.indexOf(activeSegmentIdx);
      if (pos < 0) return;
      const nextPos = Math.max(
        0,
        Math.min(segmentMap.editable.length - 1, pos + delta)
      );
      const nextIdx = segmentMap.editable[nextPos];
      if (nextIdx !== activeSegmentIdx) {
        typedDigitsRef.current = '';
        justAutoAdvancedRef.current = false;
        setActiveSegmentIdx(nextIdx);
      }
    },
    [segmentMap, activeSegmentIdx]
  );

  // Take a whole value the browser writes into the field, from a paste or
  // autofill, when the picker's parse reads it and the picker allows it.
  // With segments, it sets the parts the format shows and keeps the rest of
  // the value, as typing into each segment would, so a time keeps its day
  // where the parse would put it on today. The text goes before the commit,
  // so a host that shows its own display for what it commits, as a month
  // picker does for a day in a month it already holds, has the last word.
  // Returns whether it was taken.
  const takeWholeValue = useCallback(
    (s: string): boolean => {
      const parsed = tryParse(s);
      if (!parsed) return false;
      let next = parsed;
      if (segmentMap && value) {
        const shows = (kind: SegmentKind) =>
          segmentMap.segments.some(seg => seg.kind === kind);
        const from = (kind: SegmentKind) => (shows(kind) ? parsed : value);
        const year = from('year').getFullYear();
        // A quarter is written in the month, so showing one shows it.
        const month = (shows('quarter') ? parsed : from('month')).getMonth();
        // A kept day clamps to the new month's length, as a typed month does.
        const day = Math.min(
          from('day').getDate(),
          makeDate(year, month + 1, 0).getDate()
        );
        next = new Date(value);
        next.setFullYear(year, month, day);
        next.setHours(
          from('hours').getHours(),
          from('minutes').getMinutes(),
          from('seconds').getSeconds(),
          value.getMilliseconds()
        );
      }
      if (!isAllowed(next)) return false;
      endEntry();
      typedDigitsRef.current = '';
      typedDayRef.current = null;
      justAutoAdvancedRef.current = false;
      seedRef.current = null;
      const shown = formatFn(next, format, locale);
      submittedRef.current = shown;
      setText(shown);
      commitValue(next);
      return true;
    },
    [
      tryParse,
      segmentMap,
      value,
      isAllowed,
      endEntry,
      setText,
      formatFn,
      format,
      locale,
      commitValue,
    ]
  );

  // Leaving hands what was typed to the owner, which may keep the value it
  // had: a controlled picker whose `onChange` turns the date down. The host
  // writes the text from the value only when the value changes, so a refusal
  // would leave the typed text on show beside a value that isn't it. Each
  // leave that commits is counted, as is a fill of a field without focus,
  // and the effect, which runs once the owner's answer has rendered, writes
  // the text from the value held then.
  const [leaves, setLeaves] = useState(0);
  // Set from the clear button's press until a render shows the text the owner's
  // answer leaves, so focus leaving this field in between commits none of the
  // text from before. Between the two is the render that has the new value and
  // still the old text, whose effects the owner may move focus in.
  const discardingRef = useRef(false);
  const [discarded, setDiscarded] = useState(0);
  useClientLayoutEffect(() => {
    discardingRef.current = false;
  }, [discarded]);
  useEffect(() => {
    if (leaves === 0) return;
    setText(value ? formatFn(value, format, locale) : '');
    if (discardingRef.current) setDiscarded(leaves);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per leave
  }, [leaves]);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      // Non-editable fields may drop native readOnly when required so constraint
      // validation still runs (#3349); ignore any typed/input change here.
      if (!editable) return;
      // In segment mode the text is managed programmatically (every edit
      // re-formats from the canonical Date), so browser input is dropped,
      // which leaves the text as it was. The one exception is the browser
      // writing the whole field, as autofill does, which comes with no
      // `inputType` or with `insertReplacementText`, never as typing, a paste
      // or a drop landing in one segment: that's taken when the picker reads
      // it.
      if (activeSegmentIdx !== null && segmentEditable) {
        const { inputType } = e.nativeEvent as Partial<InputEvent>;
        if (!inputType || inputType === 'insertReplacementText') {
          // A segment stays active while focus is in the picker's popover,
          // and no blur follows a fill that lands then.
          const within = e.target.getRootNode() as Document | ShadowRoot;
          if (
            takeWholeValue(e.target.value) &&
            within.activeElement !== e.target
          ) {
            setLeaves(count => count + 1);
          }
        }
        return;
      }
      seedRef.current = null;
      // A field without focus can't be typed into, so text arriving there is
      // the browser filling it, and it commits now rather than on a blur that
      // won't come. Text the picker can't read, or may not take, stays as it
      // was written, as before.
      const root = e.target.getRootNode() as Document | ShadowRoot;
      const filled =
        root.activeElement !== e.target && editable && !disabled && !readOnly;
      if (filled && takeWholeValue(e.target.value)) {
        // No blur follows a fill, so its answer is read now.
        setLeaves(count => count + 1);
        return;
      }
      // Typed text is new text, even where it spells what was handed over
      // before, so leaving hands it over.
      submittedRef.current = null;
      setText(e.target.value);
    },
    [
      activeSegmentIdx,
      segmentEditable,
      takeWholeValue,
      editable,
      disabled,
      readOnly,
      setText,
    ]
  );

  // A pasted value the picker reads replaces the whole field rather than
  // landing in a segment. In segment mode a paste that isn't one is dropped,
  // as before.
  const handlePaste = useCallback(
    (e: React.ClipboardEvent<HTMLInputElement>) => {
      if (!segmentEditable) return;
      const pasted = e.clipboardData?.getData('text/plain');
      if (pasted && takeWholeValue(pasted)) e.preventDefault();
    },
    [segmentEditable, takeWholeValue]
  );

  // An owner that throws has given no answer to wait for.
  const discardOn = useCallback((leaveField: () => void) => {
    discardingRef.current = true;
    let done = false;
    try {
      leaveField();
      done = true;
    } finally {
      if (!done) discardingRef.current = false;
    }
    setLeaves(count => count + 1);
  }, []);

  // Commits the text where the picker reads and allows it, and counts the
  // leave, so the owner's answer shows. Returns whether it did.
  const commitText = useCallback((): boolean => {
    if (discardingRef.current) return false;
    const parsed = tryParse(text);
    if (!parsed || !isAllowed(parsed)) return false;
    submittedRef.current = text;
    commitValue(parsed);
    setLeaves(count => count + 1);
    return true;
  }, [tryParse, text, isAllowed, commitValue]);

  // Free text commits as focus reaches the button, or as the field opens the
  // popover, so the popover opens on what was typed (#3095). Text that can't
  // be read stays for the user to come back to, until they leave.
  const commitFreeText = useCallback(() => {
    if (segmentMap || isUntouched(text) || text === submittedRef.current) {
      return;
    }
    commitText();
  }, [segmentMap, isUntouched, text, commitText]);

  // Opens the popover from the field. What was typed renders first, and the
  // host's `setOpen` from that render opens it, so the value it keeps for
  // Cancel or Reset is that one, and `onOpen` sees it too.
  const setOpenRef = useLatestRef(setOpen);
  const openPopover = useCallback(() => {
    // eslint-disable-next-line @eslint-react/dom-no-flush-sync -- the host reads the value it holds as it opens, right after
    flushSync(commitFreeText);
    setOpenRef.current(true);
  }, [commitFreeText, setOpenRef]);

  // What leaving the picker does with the text: it commits what was typed,
  // and puts back the value's text where what was typed can't be read.
  const settle = useCallback(
    (resubmit: boolean) => {
      setActiveSegmentIdx(null);
      typedDigitsRef.current = '';
      justAutoAdvancedRef.current = false;
      // Leaving commits only what was typed. Re-parsing the value's display
      // could drop what the format leaves out, such as seconds, and a seed
      // nobody typed over is not the user's date.
      const untouched = isUntouched(text);
      // An open popover keeps an unused seed until it closes, so one portaled
      // outside the picker, whose focus reads as leaving, keeps it as one
      // inside does.
      if (!isOpen) seedRef.current = null;
      if (untouched) {
        if (!value && !isOpen) setText('');
        return;
      }
      // Text the owner was already handed, by a segment edit, a fill or
      // Enter, and didn't take, isn't handed over again on the way out by the
      // button. Its answer is read as for any leave.
      if (!resubmit && text === submittedRef.current) {
        setLeaves(count => count + 1);
        return;
      }
      if (!commitText()) {
        setText(value ? formatFn(value, format, locale) : '');
      }
    },
    [
      isUntouched,
      isOpen,
      text,
      commitText,
      value,
      formatFn,
      format,
      locale,
      setText,
    ]
  );

  // Whether focus went from the input to another part of the picker, its
  // button or a popover inside it, with the text not yet settled. Leaving the
  // picker from that part sends the input no blur, so the host calls `leave`.
  const unsettledRef = useRef(false);

  const handleBlur = useCallback(
    (e: React.FocusEvent<HTMLInputElement>) => {
      // The popover opens on focus by default, and the focus trap moves focus
      // into the popover panel — that fires this blur even though the user is
      // still in the same picker. Only tear down segment state and re-parse
      // when focus has truly left the picker's container.
      typedDayRef.current = null;
      endEntry();
      const nextFocus = e.relatedTarget as HTMLElement | null;
      const stayingInPicker =
        nextFocus !== null &&
        containerRef.current !== null &&
        containerRef.current.contains(nextFocus);
      unsettledRef.current = stayingInPicker;
      // Into a popover already open, the text waits: committing it would turn
      // the calendar away from the day being pressed. Focus in a popover
      // portaled outside the picker reads as leaving, and doesn't hand over
      // again what opening it just did.
      if (!stayingInPicker) settle(!isOpen);
      else if (!isOpen) commitFreeText();
      onBlur?.(e);
    },
    [containerRef, endEntry, settle, isOpen, commitFreeText, onBlur]
  );

  const dropTyped = useCallback(() => {
    typedDigitsRef.current = '';
    typedDayRef.current = null;
    justAutoAdvancedRef.current = false;
    endEntry();
  }, [endEntry]);

  // The clear button's press. The field takes focus first, so text still in
  // it settles before `commit` empties the value over it. Focus from the
  // button isn't the user arriving to pick, so it neither opens the popover
  // under `openOnFocus` nor seeds the empty field. What was typed is
  // forgotten, and the text follows the value the owner answers with.
  const clearWith = useCallback(
    (commit: () => void) => {
      closingRef.current = true;
      inputRef.current?.focus();
      closingRef.current = false;
      discardOn(commit);
      dropTyped();
      // The field may have had focus all along, on a later segment. The
      // owner may have moved it on, though.
      const input = inputRef.current;
      const hasFocus = !!input && getActiveElementInTree(input) === input;
      if (hasFocus && segmentEditable && segmentMap) {
        setActiveSegmentIdx(segmentMap.editable[0]);
      }
      setOpen(false);
    },
    [inputRef, discardOn, dropTyped, segmentEditable, segmentMap, setOpen]
  );

  const leave = useCallback(() => {
    if (!unsettledRef.current) return;
    unsettledRef.current = false;
    settle(false);
  }, [settle]);

  const handleFocus = useCallback(
    (e: React.FocusEvent<HTMLInputElement>) => {
      unsettledRef.current = false;
      const handedBack = closingRef.current;
      if (!handedBack && openOnFocus && popover && !disabled && !readOnly) {
        setOpen(true);
      }
      // Enter segment mode: prime an initial value (so editing works even when
      // empty), seed the text, and highlight the first editable segment. The
      // segment base doesn't need the seed, so focus handed back skips it.
      if (segmentEditable && segmentMap) {
        if (!value && !handedBack) {
          const seed = formatFn(makeBaseDate(), format, locale);
          seedRef.current = seed;
          setText(seed);
        }
        typedDigitsRef.current = '';
        justAutoAdvancedRef.current = false;
        setActiveSegmentIdx(segmentMap.editable[0]);
      }
      onFocus?.(e);
    },
    [
      openOnFocus,
      popover,
      disabled,
      readOnly,
      setOpen,
      segmentEditable,
      segmentMap,
      value,
      makeBaseDate,
      formatFn,
      format,
      locale,
      setText,
      onFocus,
    ]
  );

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLInputElement>) => {
      // Clicking the field opens the popover only when `openOnFocus` is on —
      // a click is just a focus. With `openOnFocus={false}` (manual-entry
      // mode) the click positions the caret for typing and the popover is
      // opened explicitly via the right launcher button (or Alt+ArrowDown).
      if (openOnFocus && popover && !disabled && !readOnly && !isOpen) {
        openPopover();
      }
      if (segmentEditable && segmentMap && inputRef.current) {
        const caret = inputRef.current.selectionStart ?? 0;
        const idx = segmentIndexAtCaret(segmentMap, caret);
        if (idx !== null) {
          justAutoAdvancedRef.current = false;
          if (idx !== activeSegmentIdx) {
            typedDigitsRef.current = '';
            endEntry();
            setActiveSegmentIdx(idx);
          }
        }
      }
      onClick?.(e);
    },
    [
      openOnFocus,
      popover,
      disabled,
      readOnly,
      isOpen,
      openPopover,
      segmentEditable,
      segmentMap,
      inputRef,
      activeSegmentIdx,
      endEntry,
      onClick,
    ]
  );

  const inSegmentMode =
    segmentEditable && segmentMap !== null && activeSegmentIdx !== null;

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      // Segment-mode key routing comes first. When segment mode isn't engaged
      // (not editable, no map, or no active segment — e.g. after a typed-text
      // fallback), unhandled keys fall through to the popover / free-form
      // handling below.
      if (inSegmentMode && segmentMap && activeSegmentIdx !== null) {
        const seg = segmentMap.segments[activeSegmentIdx];
        if (/^(Arrow|Backspace|Escape|Enter|Tab)/.test(e.key)) endEntry();
        const base = segmentBaseDate();
        const isPm = base.getHours() >= 12;
        const { editable: order } = segmentMap;
        const isLast = activeSegmentIdx === order[order.length - 1];
        switch (e.key) {
          case 'ArrowUp':
          case 'ArrowDown':
            e.preventDefault();
            // The plain arrows step the segment, so the popover opens on
            // Alt+ArrowDown and closes on Alt+ArrowUp, as a combobox's does,
            // and neither steps it.
            if (e.altKey) {
              if (e.key === 'ArrowUp') {
                if (isOpen) setOpen(false);
              } else if (!isOpen && popover) {
                setOpen(true);
              }
              return;
            }
            typedDigitsRef.current = '';
            typedDayRef.current = null;
            justAutoAdvancedRef.current = false;
            applyDateFromSegment(
              incrementSegmentValue(
                seg,
                base,
                e.key === 'ArrowUp' ? 1 : -1,
                isPm
              )
            );
            return;
          case 'ArrowRight':
            e.preventDefault();
            moveSegment(1);
            return;
          case 'ArrowLeft':
            e.preventDefault();
            moveSegment(-1);
            return;
          case 'Backspace':
            e.preventDefault();
            justAutoAdvancedRef.current = false;
            if (typedDigitsRef.current.length > 0) {
              typedDigitsRef.current = '';
            } else {
              moveSegment(-1);
            }
            return;
          case 'Escape':
            if (isOpen) {
              e.preventDefault();
              setOpen(false);
            }
            return;
          case 'Enter':
            e.preventDefault();
            justAutoAdvancedRef.current = false;
            if (closeOnSelect) setOpen(false);
            return;
          case 'Tab':
            setActiveSegmentIdx(null);
            typedDigitsRef.current = '';
            justAutoAdvancedRef.current = false;
            return;
          default:
            // AM/PM keys.
            if (seg.kind === 'ampm') {
              if (e.key === 'a' || e.key === 'A') {
                e.preventDefault();
                typedDigitsRef.current = '';
                justAutoAdvancedRef.current = false;
                applyTyped(setAmPm(base, false), isLast);
                moveSegment(1);
                return;
              }
              if (e.key === 'p' || e.key === 'P') {
                e.preventDefault();
                typedDigitsRef.current = '';
                justAutoAdvancedRef.current = false;
                applyTyped(setAmPm(base, true), isLast);
                moveSegment(1);
                return;
              }
            }
            // Typing a format separator (/, :, -, ., space) jumps to the next
            // segment, skipping over the literal punctuation — unless the field
            // just auto-advanced from the previous segment, in which case the
            // separator is ignored so the next segment isn't skipped (#3157).
            if (e.key.length === 1 && SEPARATOR_RE.test(e.key)) {
              e.preventDefault();
              typedDigitsRef.current = '';
              if (justAutoAdvancedRef.current) {
                justAutoAdvancedRef.current = false;
                return;
              }
              moveSegment(1);
              return;
            }
            // Digit entry for numeric segments.
            if (/^[0-9]$/.test(e.key) && seg.kind !== 'ampm') {
              e.preventDefault();
              justAutoAdvancedRef.current = false;
              const nextBuffer = typedDigitsRef.current + e.key;
              typedDigitsRef.current = nextBuffer;
              const kept = typedDayRef.current;
              const ofDay = seg.kind === 'day';
              const holds =
                !!kept &&
                (isSameDay(kept.on, base) ||
                  (!!kept.from && isSameDay(kept.from, base)));
              const typedDay = ofDay
                ? parseInt(nextBuffer, 10) || undefined
                : holds
                  ? kept.day
                  : undefined;
              const edited = setSegmentValue(
                seg,
                base,
                nextBuffer,
                isPm,
                typedDay
              );
              const { advance } = edited;
              // Where the picker doesn't allow the typed day, the clamped one
              // stands, rather than the edit being dropped.
              const clamped = setSegmentValue(seg, base, nextBuffer, isPm).date;
              const date =
                !isAllowed(edited.date) && isAllowed(clamped)
                  ? clamped
                  : edited.date;
              // A year short of its digits isn't held either: someone who
              // writes 24 for the year means the one on show.
              const unfinishedYear = seg.kind === 'year' && !isAllowed(date);
              if (!advance && (unfinishedYear || isUnfinishedBlocked?.(date))) {
                return;
              }
              // A day the picker refuses doesn't leave an older one typed.
              if (ofDay) typedDayRef.current = null;
              if (applyTyped(date, advance && isLast)) {
                typedDayRef.current = typedDay
                  ? { day: typedDay, on: date, from: ofDay ? undefined : base }
                  : null;
              }
              if (advance) {
                typedDigitsRef.current = '';
                moveSegment(1);
                justAutoAdvancedRef.current = true;
              }
              return;
            }
        }
      }
      // ----- free-form / popover key handling -----
      // With no segment to step, ArrowDown opens the popover with or without
      // Alt, unless the field is read-only or disabled, as focus and the
      // launcher don't open it then either. Alt+ArrowUp closes it.
      if (
        e.key === 'ArrowDown' &&
        !isOpen &&
        popover &&
        !disabled &&
        !readOnly
      ) {
        e.preventDefault();
        openPopover();
        return;
      }
      if (e.key === 'ArrowUp' && e.altKey && isOpen) {
        e.preventDefault();
        setOpen(false);
        return;
      }
      if (e.key === 'Escape' && isOpen) {
        e.preventDefault();
        setOpen(false);
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        // Untouched text has nothing to commit, as on leaving, but Enter
        // still confirms what the field shows.
        if (isUntouched(text)) {
          if (closeOnSelect) setOpen(false);
        } else {
          const parsed = tryParse(text);
          if (parsed && isAllowed(parsed)) {
            commitValue(parsed);
            submittedRef.current = text;
            if (closeOnSelect) setOpen(false);
          }
        }
      }
      onKeyDown?.(e);
    },
    [
      inSegmentMode,
      segmentMap,
      activeSegmentIdx,
      segmentBaseDate,
      endEntry,
      applyDateFromSegment,
      applyTyped,
      isUnfinishedBlocked,
      moveSegment,
      isOpen,
      setOpen,
      openPopover,
      closeOnSelect,
      popover,
      disabled,
      readOnly,
      isUntouched,
      tryParse,
      text,
      isAllowed,
      commitValue,
      onKeyDown,
    ]
  );

  return {
    segmentMap,
    activeSegmentIdx,
    segmentEditable,
    inSegmentMode,
    leave,
    dropTyped,
    clearWith,
    discardOn,
    inputHandlers: {
      onChange: handleChange,
      onFocus: handleFocus,
      onClick: handleClick,
      onKeyDown: handleKeyDown,
      onBlur: handleBlur,
      onPaste: handlePaste,
    },
  };
}
