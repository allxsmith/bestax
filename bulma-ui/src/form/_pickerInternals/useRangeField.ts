import React, { useCallback, useMemo, useRef } from 'react';
import { useFocusWithin } from '../../helpers/useFocusWithin';

export interface UseRangeFieldParams {
  /** The host's open-state setter, which fires its `onOpen` and `onClose`. */
  setOpen: (next: boolean) => void;
  /** Whether a press on the field around the inputs may open the popover. */
  opensOnPress: boolean;
  disabled?: boolean | undefined;
  /** The popover's id, which counts as inside the picker wherever it renders. */
  popoverId: string;
  /** The caller's `onFocus`, called once as focus enters the picker. */
  onFocus?: React.FocusEventHandler<HTMLDivElement> | undefined;
  /** The caller's `onBlur`, called once as focus leaves the picker. */
  onBlur?: React.FocusEventHandler<HTMLDivElement> | undefined;
  onFocusCapture?: React.FocusEventHandler<HTMLDivElement> | undefined;
}

export interface UseRangeFieldResult {
  startRef: React.RefObject<HTMLInputElement | null>;
  endRef: React.RefObject<HTMLInputElement | null>;
  /**
   * The open-state setter the two inputs' segmented entry takes: it opens
   * nothing for focus that moved inside the field.
   */
  requestOpen: (next: boolean) => void;
  /** Spread onto the root in every mode, after the caller's attributes. */
  rootHandlers: {
    onFocus: React.FocusEventHandler<HTMLDivElement>;
    onBlur: React.FocusEventHandler<HTMLDivElement>;
    onFocusCapture: React.FocusEventHandler<HTMLDivElement>;
  };
  /** The start and end inputs' `onFocus`, which note the input as the opener. */
  noteStartFocus: () => void;
  noteEndFocus: () => void;
  /** Where focus goes back as the popover closes. */
  restoreFocusRef: React.RefObject<HTMLInputElement | null>;
  /** `onMouseDown` for the element that draws the field around the inputs. */
  handleFieldMouseDown: React.MouseEventHandler<HTMLDivElement>;
}

/**
 * The focus and pointer rules of a range picker's field: two inputs and a
 * separator drawn as one text box, with one popover between them.
 */
export function useRangeField(
  params: UseRangeFieldParams
): UseRangeFieldResult {
  const {
    setOpen,
    opensOnPress,
    disabled,
    popoverId,
    onFocus,
    onBlur,
    onFocusCapture,
  } = params;
  const startRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLInputElement>(null);

  // The two inputs, the button and the popover are one control, wherever the
  // popover renders: the caller hears focus enter and leave the whole.
  const focusWithin = useFocusWithin(onFocus, onBlur, {
    portaledId: popoverId,
  });

  // Focus that moves inside the field, from one input to the other or from
  // the launcher, is not focus arriving, so it opens nothing. Set as the
  // focus is captured on the way in, and cleared once the input has handled
  // it, so a click that follows still opens the popover.
  const focusFromInsideRef = useRef(false);
  const handleFocusCapture = (e: React.FocusEvent<HTMLDivElement>) => {
    const from = e.relatedTarget as Node | null;
    focusFromInsideRef.current = !!from && e.currentTarget.contains(from);
    onFocusCapture?.(e);
  };
  const handleFocus = (e: React.FocusEvent<HTMLDivElement>) => {
    focusFromInsideRef.current = false;
    focusWithin.onFocus(e);
  };
  const requestOpen = useCallback(
    (next: boolean) => {
      if (next && focusFromInsideRef.current) return;
      setOpen(next);
    },
    [setOpen]
  );

  // Where focus goes back as the popover closes: the input focused last,
  // which is the one that opened it unless the launcher did, or the start
  // input before either has had focus.
  const openerRef = useRef<HTMLInputElement | null>(null);
  const restoreFocusRef = useMemo(
    () => ({
      get current() {
        return openerRef.current ?? startRef.current;
      },
    }),
    []
  );
  const noteStartFocus = useCallback(() => {
    openerRef.current = startRef.current;
  }, []);
  const noteEndFocus = useCallback(() => {
    openerRef.current = endRef.current;
  }, []);

  // The field reads as one text box, so a press on it that misses both
  // inputs, on its padding, the gap or the separator, goes to the nearer
  // input and does what a press on that input does.
  const handleFieldMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const startInput = startRef.current as HTMLInputElement;
    const endInput = endRef.current as HTMLInputElement;
    if (disabled || e.button !== 0) return;
    if (e.target === startInput || e.target === endInput) return;
    e.preventDefault();
    // By distance to each input's box, which holds in both directions, since
    // right to left the start is on the right, and where the two are stacked.
    const distanceTo = (input: HTMLInputElement) => {
      const { left, right, top, bottom } = input.getBoundingClientRect();
      return Math.hypot(
        Math.max(left - e.clientX, e.clientX - right, 0),
        Math.max(top - e.clientY, e.clientY - bottom, 0)
      );
    };
    (distanceTo(startInput) <= distanceTo(endInput)
      ? startInput
      : endInput
    ).focus();
    if (opensOnPress) requestOpen(true);
  };

  return {
    startRef,
    endRef,
    requestOpen,
    rootHandlers: {
      onFocus: handleFocus,
      onBlur: focusWithin.onBlur,
      onFocusCapture: handleFocusCapture,
    },
    noteStartFocus,
    noteEndFocus,
    restoreFocusRef,
    handleFieldMouseDown,
  };
}
