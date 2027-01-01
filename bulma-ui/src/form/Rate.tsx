import React, { forwardRef, useState, useCallback, useId, useRef } from 'react';
import {
  classNames,
  prefixedClassNames,
  usePrefixedClassNames,
} from '../helpers/classNames';
import { useBulmaClasses, BulmaClassesProps } from '../helpers/useBulmaClasses';
import { useControlled } from '../helpers/useControlled';
import { useFocusWithin } from '../helpers/useFocusWithin';
import { useFormReset } from '../helpers/useFormReset';
import { useMergedRef } from '../helpers/mergeRefs';
import { Icon } from '../elements/Icon';
import { useClassPrefix, useIconLibrary } from '../helpers/Config';
import { useScopedNumberFormat } from '../helpers/localeFormat';
import { hoverHandlers } from '../helpers/hoverHandlers';
import {
  useInsideField,
  useInsideControl,
  rendersOwnField,
  rendersOwnControl,
  useFieldsetDisabled,
} from './FormContext';
import { Field } from './Field';
import { Control } from './Control';
import { FormFieldProps } from './fieldProps';
import { useAutoLabelledBy } from './useAutoLabelId';
import { fieldInvalid, useFieldMessage } from './useFieldMessage';
import { bindable } from './bindable';
import type { FieldBinding } from './fieldBinding';

/** Available size modifiers for the Rate component. */
export type RateSize = 'small' | 'medium' | 'large';
type IconLibrary = 'fa' | 'mdi' | 'ion' | 'material-icons' | 'material-symbols';
type BulmaColor =
  'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';

/**
 * Props for individual rate icons.
 */
export interface RateIconProps {
  /** The index of this icon (0-based) */
  index: number;
  /** Whether this icon is currently active (filled) */
  isActive: boolean;
  /** Whether this icon is currently hovered */
  isHovered: boolean;
  /** The current value */
  value: number;
  /**
   * Fill percentage for partial icons (0-100). Used with precision < 1. On a
   * right-to-left page the pointer reads a star's fraction from its right
   * edge, so fill from the icon's inline start, for example with
   * `inset-inline-start`, to fill the side the pointer is over.
   */
  fillPercent: number;
}

/**
 * The names a Rate gives assistive technology, for another language. Each one
 * you leave out keeps its English default. A `LocaleProvider` doesn't change
 * them.
 */
export interface RateLabels {
  /**
   * The group's name when no label names it and the Rate has no `aria-label`
   * or `aria-labelledby`. An empty string keeps the default, since the group
   * needs a name.
   * @defaultValue 'Rating'
   */
  group?: string;
  /**
   * A star's name, from the value it stands for: its place, counting from 1,
   * or on the checked star, the value to hundredths when that's fractional,
   * as in 3.5. The value arrives as a number, so the plural and the way the
   * number is written are yours: `useNumberFormat` writes it in a locale. An
   * empty name keeps the default, since each star needs one.
   * @defaultValue value => `${value} star${value === 1 ? '' : 's'}`
   */
  star?: (value: number) => string;
}

/** A star's English name, as Rate writes it unless `labels.star` is set. */
const defaultStarLabel = (value: number) =>
  `${value} star${value === 1 ? '' : 's'}`;

/**
 * Props for the Rate component.
 * Inside an existing `Control` it renders no `Control` of its own. Inside an
 * outer `Field`, or a `Control` with no `Field` around it, it renders no
 * `Field` of its own either. The exception is `label`, `message`, `horizontal`
 * or `fieldClassName` in that bare `Control`: it keeps a `Field` for them,
 * nested in the `.control`, and warns in development. Wrap the `Control` in a
 * `Field` instead, and set the `label`, `horizontal` and class name on that
 * `Field`.
 * @extraProp {string} [className] - Additional CSS classes.
 * @extraProp {React.Ref<HTMLElement>} [ref] - Ref forwarded to the container element.
 * @extraProp {React.FocusEventHandler<HTMLElement>} [onFocus] - Called once, as focus comes into the control from outside it, and not as it moves between its parts: the group and its stars.
 * @extraProp {React.FocusEventHandler<HTMLElement>} [onBlur] - Called once, as focus leaves the control as a whole, and not as it moves between its parts: the group and its stars.
 */
export interface RateProps
  extends
    Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'color'>,
    Omit<BulmaClassesProps, 'size'>,
    FormFieldProps {
  /** Field label naming the rating group. Automatically associated via `aria-labelledby` on the `role="radiogroup"` container — uses your `labelProps.id` when provided, otherwise a generated one; it also replaces the fallback `aria-label` (`labels.group`, "Rating" by default). Dropped inside an outer `Field`, whose own label names the group instead through `aria-labelledby` when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`), and replaces that fallback too. An `aria-label` or `aria-labelledby` you set on the group wins over either label, which still renders but no longer names it. An `aria-labelledby` key counts even when undefined, since it is spread over the group's own, and leaves the fallback. */
  label?: React.ReactNode;
  /** Props for the label element. An explicit `id` here is used as the `aria-labelledby` target instead of a generated one; any `htmlFor` is ignored (a group label names the group, never a single control). */
  labelProps?: React.LabelHTMLAttributes<HTMLLabelElement> & {
    [key: string]: unknown;
  };
  /**
   * Help or validation text under the rating. It describes the rating group
   * through `aria-describedby`, after any ids you pass there.
   * With `messageColor="danger"` it's an error, so the group is also marked
   * `aria-invalid`, whatever the icons' `color`. Pass `aria-invalid={false}`
   * for a red message that isn't an error.
   */
  message?: React.ReactNode;
  /**
   * Form field name. When set, a hidden input is rendered. It's disabled with
   * the Rate, so a disabled Rate posts nothing.
   */
  name?: string | undefined;
  /** Optional id of the form this hidden input belongs to (use when the input lives outside the form element). */
  form?: string | undefined;
  /** Controlled value (0 to max). */
  value?: number | undefined;
  /**
   * Default value for uncontrolled usage. A reset of the control's form puts
   * the value back to this, and calls `onChange` with it when that changes the
   * value. A `value` you hold is left as it is, and `onChange` isn't called.
   */
  defaultValue?: number | undefined;
  /** Maximum rating value. */
  max?: number | undefined;
  /** Size variant. */
  size?: RateSize | undefined;
  /**
   * Whether the rating is disabled. A disabled Rate ignores clicks and keys,
   * leaves the tab order, and sets `aria-disabled` on the group and on every
   * star, so a screen reader announces them as unavailable.
   */
  disabled?: boolean | undefined;
  /**
   * Show the numeric score next to stars, written the way the `locale` of a
   * `LocaleProvider` around it writes numbers.
   */
  showScore?: boolean;
  /** Show custom text based on value. */
  showText?: boolean;
  /** Array of text labels for each rating value. */
  texts?: string[];
  /** Callback when rating changes. */
  onChange?: ((value: number) => void) | undefined;
  /** Custom icon renderer. */
  customIcon?: (props: RateIconProps) => React.ReactNode;
  /** Add spacing between icons. */
  spaced?: boolean;
  /**
   * Renders the stars in reverse order and adds `is-rtl`, whose style reverses
   * them back. So on its own it changes nothing you see, only the order a
   * screen reader meets the stars in, which it reverses. The stars follow the
   * direction of the page, or of a wrapper's `dir`, with this prop or without:
   * in a right-to-left one they run right to left, the built-in star or an
   * `iconName` icon fills a half star from its right, and the pointer reads a
   * star's fraction from its right edge. Set `dir="rtl"` on the page or a
   * wrapper for that, and leave this prop off.
   */
  rtl?: boolean;
  /** Custom icon name for the rating stars. */
  iconName?: string;
  /** Icon library to use (defaults to ConfigProvider value or 'fa'). */
  iconLibrary?: IconLibrary;
  /** Icon style variant (e.g., 'solid', 'outlined'). */
  iconVariant?: string;
  /** Additional icon modifiers. */
  iconFeatures?: string | string[];
  /**
   * Color of the active rating icons. It's their look and never an error, so
   * `danger` with a `message` doesn't mark the rating `aria-invalid`. A danger
   * `messageColor` does.
   */
  color?: BulmaColor | undefined;
  /** Rating precision (e.g., `0.5` for half stars). */
  precision?: number;
  /** Custom text displayed next to the rating. */
  customText?: string;
  /**
   * The names a screen reader hears, for another language: the group's
   * fallback name and each star's. Unset, they're English, "Rating" and
   * "3 stars". A `LocaleProvider` doesn't change them.
   */
  labels?: RateLabels;
  /**
   * Ties the rating to one field of a form: `form.field(name)` from
   * `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write
   * your own. The form then holds the rating, and `0` for none, a change and a
   * blur reach it, and the field's error shows as its `color` and `message`. It
   * takes the place of `name`, `value` and `defaultValue`.
   */
  bind?: FieldBinding<number | null | undefined> | undefined;
}

/**
 * Default star icon component.
 */
const StarIcon: React.FC<{ filled: boolean }> = ({ filled }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill={filled ? 'currentColor' : 'none'}
    stroke="currentColor"
    strokeWidth={filled ? 0 : 2}
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
    />
  </svg>
);

/**
 * Whether `element` lays out right to left, from the page's or a wrapper's
 * `dir`, as ColorPicker and Slider read it.
 */
const isRtl = (element: Element) =>
  getComputedStyle(element).direction === 'rtl';

/** Snap a value to the nearest precision step. */
function snapToPrecision(val: number, precision: number): number {
  return Math.round(val / precision) * precision;
}

/** Get fill percentage for a given icon index based on current value. */
function getFillPercent(iconIndex: number, value: number): number {
  if (value >= iconIndex + 1) return 100;
  if (value <= iconIndex) return 0;
  return Math.round((value - iconIndex) * 100);
}

const RateControl = forwardRef<HTMLDivElement, RateProps>(
  (
    {
      label,
      labelSize,
      labelProps,
      horizontal,
      message,
      messageColor,
      fieldClassName,
      value: controlledValue,
      defaultValue = 0,
      max = 5,
      size,
      disabled: disabledProp,
      showScore = false,
      showText = false,
      texts,
      onChange,
      customIcon,
      spaced = false,
      rtl = false,
      iconName,
      iconLibrary: iconLibraryProp,
      iconVariant,
      iconFeatures,
      color,
      precision = 1,
      customText,
      labels,
      name,
      form,
      className,
      ...props
    },
    ref
  ) => {
    const disabled = useFieldsetDisabled(disabledProp);
    const insideField = useInsideField();
    const insideControl = useInsideControl();
    const ownField = rendersOwnField('Rate', {
      insideField,
      insideControl,
      label,
      message,
      horizontal,
      fieldClassName,
    });
    const { ariaLabelledBy, fieldLabelProps } = useAutoLabelledBy({
      label,
      labelProps,
      rendersLabel: ownField,
      callerProps: props,
    });
    const { bulmaHelperClasses, rest } = useBulmaClasses(props);
    const focusWithin = useFocusWithin(rest.onFocus, rest.onBlur);
    const formatNumber = useScopedNumberFormat();
    const starBaseId = useId();
    const [currentValue, setOwnValue] = useControlled(
      controlledValue,
      defaultValue
    );
    const [hoverValue, setHoverValue] = useState<number | null>(null);

    // A reset of the form puts the rating back to `defaultValue`. A held value
    // stays as its owner has it.
    const groupRef = useRef<HTMLDivElement>(null);
    const setGroupRef = useMergedRef(groupRef, ref);
    useFormReset(
      groupRef,
      () => {
        if (controlledValue !== undefined) return;
        setOwnValue(defaultValue);
        if (defaultValue !== currentValue) onChange?.(defaultValue);
      },
      { form }
    );

    const defaultIconLibrary = useIconLibrary();
    const resolvedLibrary = iconLibraryProp || defaultIconLibrary || 'fa';

    const displayValue = hoverValue !== null ? hoverValue : currentValue;

    // Update value
    const updateValue = useCallback(
      (newValue: number) => {
        if (disabled) return;

        // Allow clicking same value to deselect (set to 0)
        const finalValue = newValue === currentValue ? 0 : newValue;

        setOwnValue(finalValue);
        onChange?.(finalValue);
      },
      [setOwnValue, currentValue, disabled, onChange]
    );

    // Handle click with precision support
    const handleClick = useCallback(
      (iconIndex: number, e: React.MouseEvent<HTMLSpanElement>) => {
        if (disabled) return;

        if (precision < 1) {
          const rect = e.currentTarget.getBoundingClientRect();
          let relativeX = (e.clientX - rect.left) / rect.width;
          // A star fills from its inline start: its right edge right to left.
          if (isRtl(e.currentTarget)) relativeX = 1 - relativeX;
          const rawValue = iconIndex + relativeX;
          const snapped = snapToPrecision(rawValue, precision);
          const clamped = Math.max(precision, Math.min(snapped, max));
          updateValue(clamped);
        } else {
          updateValue(iconIndex + 1);
        }
      },
      [disabled, precision, max, updateValue]
    );

    // Handle mouse enter on icon
    const handleMouseEnter = useCallback(
      (iconIndex: number) => {
        if (disabled) return;
        setHoverValue(iconIndex + 1);
      },
      [disabled]
    );

    // Handle mouse move with precision support
    const handleMouseMove = useCallback(
      (iconIndex: number, e: React.MouseEvent<HTMLSpanElement>) => {
        if (disabled || precision >= 1) return;
        const rect = e.currentTarget.getBoundingClientRect();
        let relativeX = (e.clientX - rect.left) / rect.width;
        if (isRtl(e.currentTarget)) relativeX = 1 - relativeX;
        const rawValue = iconIndex + relativeX;
        const snapped = snapToPrecision(rawValue, precision);
        const clamped = Math.max(precision, Math.min(snapped, max));
        setHoverValue(clamped);
      },
      [disabled, precision, max]
    );

    // Handle mouse leave
    const handleMouseLeave = useCallback(() => {
      setHoverValue(null);
    }, []);

    // Handle keyboard
    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent) => {
        if (disabled) return;

        let newValue = currentValue;
        const step = precision < 1 ? precision : 1;

        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
          e.preventDefault();
          newValue = Math.min(currentValue + step, max);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
          e.preventDefault();
          newValue = Math.max(currentValue - step, 0);
        } else if (e.key === 'Home') {
          e.preventDefault();
          newValue = 0;
        } else if (e.key === 'End') {
          e.preventDefault();
          newValue = max;
        }

        // Round to avoid floating point issues
        newValue = Math.round(newValue * 1000) / 1000;

        if (newValue !== currentValue) {
          setOwnValue(newValue);
          onChange?.(newValue);
        }
      },
      [currentValue, max, precision, disabled, setOwnValue, onChange]
    );

    // Get text for current value
    const getText = () => {
      if (!showText || !texts) return null;
      const wholeIndex = Math.ceil(displayValue) - 1;
      const baseText = texts[wholeIndex] || null;
      if (!baseText) return null;
      // For fractional hover values with precision < 1, append "+"
      if (precision < 1 && hoverValue !== null && hoverValue % 1 !== 0) {
        return `${baseText}+`;
      }
      return baseText;
    };

    // Format score display
    const getScoreDisplay = () => {
      const fractional = precision < 1 && currentValue % 1 !== 0;
      if (formatNumber) {
        return formatNumber(
          currentValue,
          fractional
            ? { minimumFractionDigits: 1, maximumFractionDigits: 1 }
            : undefined
        );
      }
      if (fractional) {
        return currentValue.toFixed(1);
      }
      return currentValue;
    };

    // Generate classes
    const classPrefix = useClassPrefix();
    const rateClasses = usePrefixedClassNames('rate', {
      [`is-${size}`]: size,
      'is-disabled': disabled,
      'is-spaced': spaced,
      'is-rtl': rtl,
      [`is-${color}`]: color,
    });

    const combinedClasses = classNames(
      rateClasses,
      bulmaHelperClasses,
      className
    );

    // Render a single icon based on priority: customIcon > iconName > default SVG
    const renderIcon = (
      iconIndex: number,
      isActive: boolean,
      fillPercent: number
    ) => {
      const iconProps: RateIconProps = {
        index: iconIndex,
        isActive,
        isHovered: hoverValue !== null && iconIndex < hoverValue,
        value: displayValue,
        fillPercent,
      };

      if (customIcon) {
        return customIcon(iconProps);
      }

      if (iconName) {
        return (
          <Icon
            name={iconName}
            library={resolvedLibrary}
            variant={iconVariant}
            features={iconFeatures}
          />
        );
      }

      return <StarIcon filled={isActive} />;
    };

    // Render partial icon with layered approach
    const renderPartialIcon = (iconIndex: number, fillPercent: number) => {
      if (customIcon) {
        // For custom icons, pass fillPercent and let consumer handle it
        const iconProps: RateIconProps = {
          index: iconIndex,
          isActive: fillPercent > 0,
          isHovered: hoverValue !== null && iconIndex < (hoverValue ?? 0),
          value: displayValue,
          fillPercent,
        };
        return customIcon(iconProps);
      }

      if (iconName) {
        return (
          <span
            className={prefixedClassNames(classPrefix, 'rate-icon-partial')}
            style={
              {
                '--rate-fill-percent': `${fillPercent}%`,
              } as React.CSSProperties
            }
          >
            <span className={prefixedClassNames(classPrefix, 'rate-icon-bg')}>
              <Icon
                name={iconName}
                library={resolvedLibrary}
                variant={iconVariant}
                features={iconFeatures}
              />
            </span>
            <span className={prefixedClassNames(classPrefix, 'rate-icon-fg')}>
              <Icon
                name={iconName}
                library={resolvedLibrary}
                variant={iconVariant}
                features={iconFeatures}
              />
            </span>
          </span>
        );
      }

      // Default SVG with clipPath for partial fill. The id is this Rate's, so
      // another Rate on the page can't take its clip, with only the characters
      // a `url(#…)` reference keeps as they are, as Tour's mask id has.
      const clipId = `${starBaseId.replace(/[^\w-]/g, '')}-clip-${iconIndex}`;
      return (
        <svg
          className={prefixedClassNames(classPrefix, 'rate-star-partial')}
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <defs>
            <clipPath id={clipId}>
              <rect
                x="0"
                y="0"
                width={`${(fillPercent / 100) * 24}`}
                height="24"
              />
            </clipPath>
          </defs>
          {/* Background: empty star */}
          <path
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
          />
          {/* Foreground: filled portion, drawn as a filled star is */}
          <path
            className={prefixedClassNames(classPrefix, 'rate-star-fill')}
            clipPath={`url(#${clipId})`}
            fill="currentColor"
            d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
          />
        </svg>
      );
    };

    // The star the value falls in is the checked radio, and it carries the
    // value: a radiogroup takes no aria-value* of its own. A fractional value
    // names that star by the value itself ("3.5 stars"). Both go by the value
    // as that name writes it, to hundredths, so a value a hair over a whole
    // number checks that number's star under its own name, and no two stars
    // share a name.
    const shownValue = Number(currentValue.toFixed(2));
    // An empty name would leave the star with none, so it keeps the default.
    const starLabel = (value: number) =>
      labels?.star?.(value) || defaultStarLabel(value);
    const checkedIndex =
      shownValue > 0 ? Math.min(Math.ceil(shownValue), max) - 1 : -1;

    // Render icons
    const renderIcons = () => {
      const icons = [];

      for (let i = 0; i < max; i++) {
        const iconIndex = rtl ? max - 1 - i : i;
        const fillPercent = getFillPercent(iconIndex, displayValue);
        const isActive = fillPercent === 100;
        const isHovered = hoverValue !== null && iconIndex < hoverValue;
        const isPartial = fillPercent > 0 && fillPercent < 100;

        const icon = isPartial
          ? renderPartialIcon(iconIndex, fillPercent)
          : renderIcon(iconIndex, isActive, fillPercent);

        icons.push(
          <span
            key={iconIndex}
            className={prefixedClassNames(classPrefix, 'rate-item', {
              'is-active': isActive,
              'is-hovered': isHovered,
            })}
            onClick={e => handleClick(iconIndex, e)}
            {...hoverHandlers<HTMLSpanElement>(hovered =>
              hovered ? handleMouseEnter(iconIndex) : handleMouseLeave()
            )}
            onMouseMove={e => handleMouseMove(iconIndex, e)}
            id={`${starBaseId}-${iconIndex}`}
            role="radio"
            aria-checked={iconIndex === checkedIndex}
            aria-label={starLabel(
              iconIndex === checkedIndex && shownValue % 1 !== 0
                ? shownValue
                : iconIndex + 1
            )}
            // The group's aria-disabled covers its stars too, but a screen
            // reader that doesn't carry it down still hears it here.
            aria-disabled={disabled || undefined}
            tabIndex={-1}
          >
            {icon}
          </span>
        );
      }

      return icons;
    };

    const text = getText();

    const { messageEl, describedBy } = useFieldMessage(
      message,
      messageColor,
      props['aria-describedby']
    );

    const rateItemsClass = usePrefixedClassNames('rate-items');
    const rateScoreClass = usePrefixedClassNames('rate-score');
    const rateTextClass = usePrefixedClassNames('rate-text');
    const rateCustomTextClass = usePrefixedClassNames('rate-custom-text');

    const rateElement = (
      <div
        ref={setGroupRef}
        className={combinedClasses}
        role="radiogroup"
        // Fallback name only: a wired label names the group via labelledby.
        aria-label={ariaLabelledBy ? undefined : labels?.group || 'Rating'}
        aria-labelledby={ariaLabelledBy}
        // Focus stays on the group, so point it at the checked star for
        // assistive technology to announce as the value changes.
        aria-activedescendant={
          checkedIndex >= 0 ? `${starBaseId}-${checkedIndex}` : undefined
        }
        // Dimmed and out of the tab order isn't enough: a screen reader
        // reaching the stars by its own navigation needs to hear it too.
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : 0}
        onKeyDown={handleKeyDown}
        {...rest}
        {...focusWithin}
        aria-describedby={describedBy}
        // `color` is the icons' look, such as red hearts, and not an error.
        aria-invalid={fieldInvalid(
          message,
          undefined,
          messageColor,
          props['aria-invalid']
        )}
      >
        <div className={rateItemsClass}>{renderIcons()}</div>
        {showScore && (
          <span className={rateScoreClass}>{getScoreDisplay()}</span>
        )}
        {text && <span className={rateTextClass}>{text}</span>}
        {customText && (
          <span className={rateCustomTextClass}>{customText}</span>
        )}
        {name && (
          <input
            type="hidden"
            name={name}
            value={currentValue}
            form={form}
            disabled={disabled}
          />
        )}
      </div>
    );

    let content = rateElement;

    if (rendersOwnControl('Rate', { insideControl })) {
      content = <Control>{content}</Control>;
    }

    if (ownField) {
      return (
        <Field
          label={label}
          labelSize={labelSize}
          labelProps={fieldLabelProps}
          horizontal={horizontal}
          className={fieldClassName}
        >
          {content}
          {messageEl}
        </Field>
      );
    }

    return (
      <>
        {content}
        {messageEl}
      </>
    );
  }
);

/**
 * The `Rate` component provides a star/icon-based rating system.
 *
 * @function
 * @param {RateProps} props - Props for the Rate component.
 * @param {React.Ref<HTMLDivElement>} ref - Forwarded ref to the container element.
 * @returns {JSX.Element} The rendered rating component.
 *
 * @example
 * // Basic 5-star rating
 * <Rate defaultValue={3} />
 *
 * @example
 * // With color and precision
 * <Rate defaultValue={3.5} color="warning" precision={0.5} showScore />
 *
 * @example
 * // With Font Awesome icons
 * <Rate iconName="star" iconLibrary="fa" iconVariant="solid" />
 */
export const Rate = bindable(RateControl, { empty: 0 });

Rate.displayName = 'Rate';

export default Rate;
