// INTERNAL: not exported from src/index.ts, except the `PickerPreset` type. The
// list of ready-made values a picker shows beside its calendar.
import React from 'react';
import { useIsHydrated } from '../../helpers/useIsHydrated';
import { usePrefixedClassNames } from '../../helpers/classNames';

/** A ready-made value a picker offers beside its calendar, such as "Today". */
export interface PickerPreset<T> {
  /** What the button shows. An icon alone needs words for a screen reader too. */
  label: React.ReactNode;
  /**
   * The value a click picks, of the type the picker's own `value` has, or a
   * function that returns it. A function runs on each render, to tell whether
   * the button is disabled, and again on the click, so "Today" picks the
   * right day on a page left open overnight. A button that was disabled stays
   * so until the picker renders again. Keep the function quick, with no side
   * effects.
   */
  value: T | (() => T);
}

const presetValue = <T,>({ value }: PickerPreset<T>): T =>
  typeof value === 'function' ? (value as () => T)() : value;

export interface PickerPresetsProps<T> {
  presets: PickerPreset<T>[] | undefined;
  /** Whether the picker can't take a value, so its button is disabled. */
  isRuledOut: (value: T) => boolean;
  /** Called with a value the picker can take. */
  onPick: (value: T) => void;
  /** The picker is disabled or read-only, and so is every button. */
  disabled: boolean | undefined;
  /** Names the list. */
  label: string;
  size: 'small' | 'medium' | 'large' | undefined;
  /** The element round the list and the calendar. */
  wrapperRef?: React.Ref<HTMLDivElement>;
  /** Hears the keys pressed in the list, and in the calendar. */
  onKeyDown?: React.KeyboardEventHandler<HTMLDivElement>;
  /** The calendar the list sits beside. */
  children: React.ReactNode;
}

/**
 * The calendar with its presets beside it, or as it is without the prop. An
 * empty list keeps the wrapper, so one that fills in later, as from a fetch,
 * leaves the calendar mounted, with its focus and a range half picked.
 */
export function PickerPresets<T>({
  presets,
  isRuledOut,
  onPick,
  disabled,
  label,
  size,
  wrapperRef,
  onKeyDown,
  children,
}: PickerPresetsProps<T>) {
  // A function can read the clock, which a server and the reader can read
  // differently, so what it rules out waits until the page has hydrated.
  const hydrated = useIsHydrated();
  const layoutClass = usePrefixedClassNames('dateinput-with-presets');
  const listClass = usePrefixedClassNames('dateinput-presets', {
    [`is-${size}`]: !!size,
  });
  const presetClass = usePrefixedClassNames('dateinput-preset');
  if (!presets) return <>{children}</>;

  const isOff = (preset: PickerPreset<T>) =>
    (hydrated || typeof preset.value !== 'function') &&
    isRuledOut(presetValue(preset));

  return (
    <div ref={wrapperRef} className={layoutClass} onKeyDown={onKeyDown}>
      {/* Safari drops the list's role along with its markers. */}
      {presets.length > 0 && (
        <ul className={listClass} role="list" aria-label={label}>
          {presets.map((preset, i) => (
            <li key={i}>
              <button
                type="button"
                className={presetClass}
                disabled={disabled || isOff(preset)}
                onClick={() => {
                  const value = presetValue(preset);
                  if (!isRuledOut(value)) onPick(value);
                }}
              >
                {preset.label}
              </button>
            </li>
          ))}
        </ul>
      )}
      {children}
    </div>
  );
}
