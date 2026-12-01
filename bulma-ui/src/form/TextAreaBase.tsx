import React, { forwardRef, useCallback, useRef } from 'react';
import { classNames, usePrefixedClassNames } from '../helpers/classNames';
import { useBulmaClasses, BulmaClassesProps } from '../helpers/useBulmaClasses';
import { mergeBulmaStyles } from '../helpers/mergeBulmaStyles';
import { warnOnce } from '../helpers/devWarnings';
import { useAutoSizeFallback } from '../helpers/useAutoSizeFallback';
import { useClientLayoutEffect } from '../helpers/useClientLayoutEffect';
import { useFieldLabelTarget, useFieldsetDisabled } from './FormContext';

/**
 * Props for the TextArea component.
 */
export interface TextAreaBaseProps
  extends
    Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'size'>,
    Omit<BulmaClassesProps, 'color'> {
  /** Bulma color modifier for the textarea. */
  color?:
    | 'primary'
    | 'link'
    | 'info'
    | 'success'
    | 'warning'
    | 'danger'
    | 'black'
    | 'dark'
    | 'light'
    | 'white'
    | undefined;
  /** Size modifier for the textarea. */
  size?: 'small' | 'medium' | 'large' | undefined;
  /**
   * Adds the `is-rounded` class to the `<textarea>`. Bulma styles it on `.input` only, so the
   * textarea's corners don't change.
   */
  isRounded?: boolean;
  /**
   * Adds the `is-static` class to the `<textarea>`. Bulma styles it on `.input` only, so the
   * textarea keeps its border, background and padding.
   */
  isStatic?: boolean;
  /** Applies hovered state. */
  isHovered?: boolean;
  /** Applies focused state. */
  isFocused?: boolean;
  /**
   * Accepted and ignored: `TextAreaBase` renders no loading state. The spinner belongs to the
   * wrapping `Control`, so set `isLoading` on that `Control`.
   */
  isLoading?: boolean;
  /** Applies Bulma's is-active modifier. */
  isActive?: boolean;
  /** Fixed textarea size (no resize). */
  hasFixedSize?: boolean;
  /**
   * Grows the textarea with its content, from `minRows` up to `maxRows`, and
   * then scrolls. Adds the `has-auto-size` class, which bestax's CSS sizes
   * with `field-sizing: content` and gives no resize handle. In a browser
   * without `field-sizing` it measures the text as it changes instead.
   * The bounds come from bestax's CSS: with Bulma's stylesheet alone the
   * field still grows, but `rows`, `minRows` and `maxRows` don't reliably
   * bound it. They're written in the `lh` unit, so in a browser without it
   * (Chrome before 109, Firefox before 120, Safari before 16.4) they set no
   * bound either.
   * An empty field is as tall as its placeholder, so a long placeholder can
   * make it taller. An inline `style.height` or `blockSize` stops it
   * growing, and an inline `minHeight` or `maxHeight` (or `minBlockSize` or
   * `maxBlockSize`) replaces the bound it sets.
   * Where it measures, a value set on the element rather than through
   * `value` (`ref.current.value = …`) resizes it at the next `input` event.
   */
  hasAutoSize?: boolean;
  /**
   * The fewest lines a `hasAutoSize` textarea shows. Does nothing without
   * `hasAutoSize`.
   * @defaultValue rows, or else 8em (Bulma's textarea min height)
   */
  minRows?: number | undefined;
  /**
   * The most lines a `hasAutoSize` textarea grows to before it scrolls. One
   * below `minRows` is raised to it. Does nothing without `hasAutoSize`.
   * With no resize handle, a tall field can outgrow the screen when the page
   * is zoomed in, so keep it modest.
   * @defaultValue 40em (Bulma's textarea max height)
   */
  maxRows?: number | undefined;
  /** Additional CSS classes to apply. */
  className?: string | undefined;
  /** Disables the textarea. */
  disabled?: boolean | undefined;
  /** Read-only textarea. */
  readOnly?: boolean | undefined;
  /**
   * Number of visible text lines. With `hasAutoSize`, the fewest lines when
   * `minRows` isn't set.
   */
  rows?: number | undefined;
}

/**
 * The height of `count` lines of a textarea, with its padding and border, as
 * Bulma sizes it: `1lh` is a line of its own font.
 */
const linesHeight = (count: number) =>
  `calc(${count} * 1lh + 2 * var(--bulma-textarea-padding) + 2 * var(--bulma-control-border-width))`;

/**
 * Bulma TextArea component with Bulma helper class support.
 *
 * @function
 * @param {TextAreaBaseProps} props - Props for the TextAreaBase component.
 * @returns {JSX.Element} The rendered textarea element.
 * @see {@link https://bulma.io/documentation/form/textarea/ | Bulma Textarea documentation}
 */
export const TextAreaBase = forwardRef<HTMLTextAreaElement, TextAreaBaseProps>(
  (
    {
      color,
      size,
      isRounded,
      isStatic,
      isHovered,
      isFocused,
      isLoading: _isLoading,
      isActive,
      hasFixedSize,
      hasAutoSize,
      minRows,
      maxRows,
      className,
      disabled: disabledProp,
      readOnly,
      rows,
      style,
      ...props
    },
    ref
  ) => {
    const disabled = useFieldsetDisabled(disabledProp);

    // The bounds in lines, with `rows` standing in for `minRows`, and the
    // most raised to the fewest.
    const fewestRows = hasAutoSize ? (minRows ?? rows) : undefined;
    const mostRows =
      !hasAutoSize || maxRows === undefined
        ? undefined
        : Math.max(maxRows, fewestRows ?? maxRows);
    if (!hasAutoSize && (minRows !== undefined || maxRows !== undefined)) {
      warnOnce(
        'TextArea:rows-without-auto-size',
        "[bestax-bulma] A TextArea's minRows and maxRows do nothing without " +
          'hasAutoSize. Set hasAutoSize to grow it with its content, or use ' +
          'rows for a fixed number of lines.'
      );
    }
    if (hasAutoSize && maxRows !== undefined && mostRows !== maxRows) {
      warnOnce(
        'TextArea:max-rows-below-min',
        `[bestax-bulma] A TextArea's maxRows (${maxRows}) is below its ` +
          `minRows, or its rows, so it grows to ${mostRows} lines, the ` +
          'fewest it shows. Set maxRows to at least minRows.'
      );
    }
    const inlineHeight =
      style?.height !== undefined || style?.blockSize !== undefined;
    if (
      hasAutoSize &&
      (inlineHeight ||
        style?.minHeight !== undefined ||
        style?.maxHeight !== undefined ||
        style?.minBlockSize !== undefined ||
        style?.maxBlockSize !== undefined)
    ) {
      warnOnce(
        'TextArea:auto-size-inline-height',
        '[bestax-bulma] A hasAutoSize TextArea was given an inline height, ' +
          'minHeight or maxHeight, or a block size. A height stops it ' +
          'growing, and a min or max replaces the bounds it sets. Use ' +
          'minRows and maxRows instead.'
      );
    }

    // The textarea's own ref, merged with the forwarded one. A callback ref's
    // return value is handed back, so React 19 still runs a cleanup it
    // returns, as it did when the ref went straight to the textarea.
    const textareaRef = useRef<HTMLTextAreaElement | null>(null);
    const setRefs = useCallback(
      (node: HTMLTextAreaElement | null) => {
        textareaRef.current = node;
        if (typeof ref === 'function') return ref(node);
        if (ref) ref.current = node;
      },
      [ref]
    );
    const autoSize = !!hasAutoSize && !inlineHeight;
    const remeasure = useAutoSizeFallback(textareaRef, autoSize);

    const { bulmaHelperClasses, rest } = useBulmaClasses({
      color,
      ...props,
    });
    // A labeled Field's generated id when no user id arrived (rest.id may be
    // an undefined own key), reported to that Field (#1004).
    const id = useFieldLabelTarget(rest.id);

    // Note: `is-loading` is intentionally NOT applied to the <textarea> itself —
    // Bulma documents `<div class="control is-loading">` as the loading pattern
    // for textareas, not `<textarea class="textarea is-loading">`. The convenience
    // <TextArea> component routes its `isLoading` prop to the wrapping Control.
    const mainClass = usePrefixedClassNames('textarea', {
      [`is-${color}`]: !!color,
      [`is-${size}`]: !!size,
      'is-rounded': isRounded,
      'is-static': isStatic,
      'is-hovered': isHovered,
      'is-focused': isFocused,
      'is-active': isActive,
      'has-fixed-size': hasFixedSize,
      'has-auto-size': hasAutoSize,
    });
    const textareaClass = classNames(mainClass, bulmaHelperClasses, className);

    // The bounds as Bulma's own textarea heights, which bestax's stylesheet
    // reads, and the server renders. The fallback reads the min and max
    // height they give.
    const boundsStyle =
      fewestRows === undefined && mostRows === undefined
        ? undefined
        : ({
            ...(fewestRows !== undefined && {
              '--bulma-textarea-min-height': linesHeight(fewestRows),
            }),
            ...(mostRows !== undefined && {
              '--bulma-textarea-max-height': linesHeight(mostRows),
            }),
          } as React.CSSProperties);

    // Where the fallback runs, it measures again after a render that changed
    // what sets the height, and not after every render.
    useClientLayoutEffect(() => {
      remeasure();
    }, [
      remeasure,
      autoSize,
      rest.value,
      rest.defaultValue,
      rest.placeholder,
      textareaClass,
      rows,
      minRows,
      maxRows,
      style?.minHeight,
      style?.maxHeight,
      style?.minBlockSize,
      style?.maxBlockSize,
    ]);

    return (
      <textarea
        ref={setRefs}
        className={textareaClass}
        disabled={disabled}
        readOnly={readOnly}
        rows={rows}
        {...rest}
        style={mergeBulmaStyles(boundsStyle, style)}
        // After the spread, which may carry an undefined id key.
        id={id}
      />
    );
  }
);
TextAreaBase.displayName = 'TextAreaBase';

export default TextAreaBase;
