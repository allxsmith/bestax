import React, { forwardRef, useCallback, useRef } from 'react';
import { classNames, usePrefixedClassNames } from '../helpers/classNames';
import { useMergedRef } from '../helpers/mergeRefs';
import {
  useBulmaClasses,
  BulmaClassesProps,
  validColors,
} from '../helpers/useBulmaClasses';
import { useClientLayoutEffect } from '../helpers/useClientLayoutEffect';
import {
  useCheckboxesGroup,
  useFieldsetDisabled,
  useRegisterChecked,
} from './FormContext';
import { fieldInvalid, useFieldMessage } from './useFieldMessage';
import { bindable, readChecked } from './bindable';
import type { FieldBinding } from './fieldBinding';

/**
 * The values the Checkbox `color` prop accepts, as a readonly tuple.
 *
 * `CheckboxProps['color']` is typed from it, so the two list the same values.
 * Map over it to build a color picker, or check a value that arrives at
 * runtime before passing it in: the component adds no color class for a value
 * outside the tuple.
 *
 * @example
 * import { Checkbox, checkboxColors } from '@allxsmith/bestax-bulma';
 *
 * checkboxColors.map(color => (
 *   <Checkbox key={color} color={color}>
 *     {color}
 *   </Checkbox>
 * ));
 */
export const checkboxColors = [
  'primary',
  'link',
  'info',
  'success',
  'warning',
  'danger',
] as const;

/**
 * The values the Checkbox `size` prop accepts, as a readonly tuple.
 *
 * `CheckboxProps['size']` is typed from it, so the two list the same values.
 * Use it to offer a size choice or to check a value that arrives at runtime:
 * the component adds no size class for a value outside the tuple. These are
 * element sizes, not the spacing scale in `validSizes`.
 *
 * @example
 * import { checkboxSizes } from '@allxsmith/bestax-bulma';
 *
 * type CheckboxSize = (typeof checkboxSizes)[number];
 */
export const checkboxSizes = ['small', 'normal', 'medium', 'large'] as const;

/**
 * Props for the Checkbox component.
 *
 * @helperProps Helper props go on the outer `<label>`, with `className`. The
 * other attributes go on the `<input>`.
 */
export interface CheckboxProps
  extends
    Omit<
      React.InputHTMLAttributes<HTMLInputElement>,
      'size' | 'type' | 'color'
    >,
    Omit<BulmaClassesProps, 'color' | 'backgroundColor' | 'size'> {
  /** Color of the checkbox. */
  color?: (typeof checkboxColors)[number] | undefined;
  /** Size of the checkbox. */
  size?: (typeof checkboxSizes)[number] | undefined;
  /** Text color helper. */
  textColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /** Whether the checkbox is disabled. */
  disabled?: boolean | undefined;
  /**
   * Shows the mixed state, as in a "Select all" box when some of what it
   * covers is checked. It's a look and an announcement only: `checked` is
   * still the value, and a click still toggles `checked`. Set to `true` or
   * `false`, it's controlled: a browser clears the mixed state on a click,
   * so the component sets it again from this prop after every click and
   * every render. Unset isn't `false`. The component leaves the input's own
   * `indeterminate` property alone, so a ref can set it, and going from set
   * to unset clears it once and hands it back. It has no HTML attribute, so
   * server-rendered markup can't carry it, and a mixed box renders unmixed
   * until hydration.
   */
  indeterminate?: boolean;
  /**
   * Additional CSS classes, on the outer `<label>`. That's the element that
   * declares the `--bulma-checkbox-*` variables, so a class is how to set
   * one: `style` and the other input attributes go to the `<input>`. Name
   * `.styled-checkbox` beside your class in the selector, so it beats the
   * label's own declaration whatever order the stylesheets load in. A
   * `color` prop declares the fills again on `.styled-checkbox.is-<color>`,
   * which ties that selector, so leave `color` unset when a class sets them.
   */
  className?: string | undefined;
  /** The label/content for the checkbox. */
  children?: React.ReactNode;
  /**
   * Help or validation text under the box. It describes the `<input>` through
   * `aria-describedby`, after any ids you pass there. With `color="danger"`,
   * or `messageColor="danger"` and no `color`, it's an error, so the input is
   * also marked `aria-invalid`. Pass `aria-invalid={false}` for a red box that
   * isn't invalid.
   */
  message?: React.ReactNode;
  /** Bulma color for the message. */
  messageColor?: 'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';
  /**
   * Ties the box to one field of a form: `form.field(name)` from
   * `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write
   * your own. The form then holds `true` or `false`, a change and a blur reach
   * it, and the field's error shows as its `color` and `message`. It takes the
   * place of `name`, `checked` and `defaultChecked`. `value` stays yours. For
   * several boxes that fill one array, bind their `Checkboxes`.
   */
  bind?: FieldBinding<boolean | null | undefined> | undefined;
}

const CheckboxControl = forwardRef<HTMLInputElement, CheckboxProps>(
  (
    {
      color,
      size,
      className,
      children,
      textColor,
      disabled: disabledProp,
      name,
      value,
      checked,
      defaultChecked,
      indeterminate,
      onChange,
      message,
      messageColor,
      ...props
    },
    ref
  ) => {
    const disabled = useFieldsetDisabled(disabledProp);
    const { bulmaHelperClasses, rest } = useBulmaClasses({
      color: textColor,
      ...props,
    });

    const { messageEl, describedBy } = useFieldMessage(
      message,
      messageColor,
      rest['aria-describedby']
    );

    // The input's own ref, merged with the forwarded one.
    const inputRef = useRef<HTMLInputElement | null>(null);
    const setRefs = useMergedRef(inputRef, ref);

    // `indeterminate` is a DOM property with no attribute, so it's set on the
    // input rather than rendered. A click clears it, so this runs after every
    // render, not only when the prop changes. Unset, it's left alone, so a
    // ref that sets the property itself still works. `ownsIndeterminateRef`
    // remembers that this component set it, so a prop that goes back to unset
    // clears the dash once instead of leaving it on.
    const ownsIndeterminateRef = useRef(false);
    useClientLayoutEffect(() => {
      if (indeterminate !== undefined) {
        ownsIndeterminateRef.current = true;
        inputRef.current!.indeterminate = indeterminate;
      } else if (ownsIndeterminateRef.current) {
        ownsIndeterminateRef.current = false;
        inputRef.current!.indeterminate = false;
      }
    });

    // Inherit name + selection state from a surrounding <Checkboxes> group.
    // Local props always win over the group (explicit > implicit).
    const group = useCheckboxesGroup();
    const effectiveName = name ?? group?.name;

    // Group-managed checked state — only when the group manages the selection
    // (it was given `value`, `defaultValue` or `onChange`) AND this Checkbox
    // has a value to compare against. Local `checked` always wins. A group
    // given only `onChange` holds no value until its first change, and until
    // then the box shows its own `defaultChecked`, controlled all the same,
    // so that change doesn't flip it from uncontrolled to controlled.
    const valueKey = value === undefined ? undefined : String(value);
    const groupManaged =
      group?.onChange !== undefined && valueKey !== undefined;
    const groupHas =
      groupManaged &&
      (group!.value ? group!.value.includes(valueKey!) : !!defaultChecked);
    const effectiveChecked =
      checked !== undefined ? checked : groupManaged ? groupHas : undefined;
    // When the group manages checked, suppress local defaultChecked to avoid
    // the controlled/uncontrolled React warning.
    const effectiveDefaultChecked = groupManaged ? undefined : defaultChecked;
    // What the box starts as, so the group's first change starts from it.
    useRegisterChecked(group, valueKey, !!(checked ?? defaultChecked));

    const handleChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        // The click that got here cleared the mixed state. Put it back now,
        // since a click that changes no state renders nothing to do it.
        if (indeterminate !== undefined) e.target.indeterminate = indeterminate;
        // Local onChange always fires.
        onChange?.(e);
        // Dispatch to the group additionally — toggle this value's
        // membership in the group's array, or in what was checked when the
        // group holds no value yet.
        if (group?.onChange && valueKey !== undefined) {
          const currentArr = group.value ?? group.startingValue!();
          const next = e.target.checked
            ? currentArr.includes(valueKey)
              ? currentArr
              : [...currentArr, valueKey]
            : currentArr.filter(v => v !== valueKey);
          group.onChange(next);
        }
      },
      [onChange, group, valueKey, indeterminate]
    );

    const mainClass = usePrefixedClassNames('styled-checkbox', 'checkbox', {
      [`is-${color}`]: color && checkboxColors.includes(color),
      [`is-${size}`]: size && checkboxSizes.includes(size),
    });
    const checkboxClass = classNames(mainClass, bulmaHelperClasses, className);
    const checkClass = usePrefixedClassNames('check');
    const controlLabelClass = usePrefixedClassNames('control-label');

    // React 18 writes `value={undefined}` as `value=""`, and a checked input
    // then posts '' where the browser sends 'on', so the attribute is spread
    // only when a value was given (#3035).
    return (
      <>
        <label className={checkboxClass}>
          <input
            ref={setRefs}
            type="checkbox"
            disabled={disabled}
            name={effectiveName}
            {...(value !== undefined && { value })}
            checked={effectiveChecked}
            defaultChecked={effectiveDefaultChecked}
            onChange={handleChange}
            {...rest}
            aria-describedby={describedBy}
            aria-invalid={fieldInvalid(
              message,
              color,
              messageColor,
              rest['aria-invalid']
            )}
          />
          <span className={checkClass} />
          {children && <span className={controlLabelClass}>{children}</span>}
        </label>
        {messageEl}
      </>
    );
  }
);

/**
 * The `Checkbox` component provides a Bulma-styled checkbox input.
 *
 * @function
 * @param {CheckboxProps} props - Props for the Checkbox component.
 * @returns {JSX.Element} The rendered checkbox element.
 *
 * @example
 * // Basic checkbox
 * <Checkbox>Accept terms</Checkbox>
 *
 * @example
 * // Inside a group
 * <Checkboxes name="tags" defaultValue={['react']}>
 *   <Checkbox value="react">React</Checkbox>
 *   <Checkbox value="vue">Vue</Checkbox>
 * </Checkboxes>
 */
export const Checkbox = bindable(CheckboxControl, {
  empty: false,
  valueProp: 'checked',
  read: readChecked,
});

Checkbox.displayName = 'Checkbox';

export default Checkbox;
