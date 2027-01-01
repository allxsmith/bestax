import React, { forwardRef } from 'react';
import { classNames, usePrefixedClassNames } from '../helpers/classNames';
import {
  useBulmaClasses,
  BulmaClassesProps,
  validColors,
} from '../helpers/useBulmaClasses';
import { useFieldsetDisabled } from './FormContext';
import { fieldInvalid, useFieldMessage } from './useFieldMessage';
import { bindable, readChecked } from './bindable';
import type { FieldBinding } from './fieldBinding';

/**
 * The values the Switch `color` and `passiveType` props accept, as a readonly
 * tuple.
 *
 * Both props are typed from it, so they list the same values. Map over it to
 * build a color picker, or check a value that arrives at runtime before
 * passing it in: the component adds no class for a value outside the tuple.
 *
 * @example
 * import { Switch, switchColors } from '@allxsmith/bestax-bulma';
 *
 * switchColors.map(color => (
 *   <Switch key={color} color={color} defaultChecked>
 *     {color}
 *   </Switch>
 * ));
 */
export const switchColors = [
  'primary',
  'link',
  'info',
  'success',
  'warning',
  'danger',
] as const;

/**
 * The values the Switch `size` prop accepts, as a readonly tuple.
 *
 * `SwitchProps['size']` is typed from it, so the two list the same values. Use
 * it to offer a size choice or to check a value that arrives at runtime: the
 * component adds no size class for a value outside the tuple. These are
 * element sizes, not the spacing scale in `validSizes`.
 *
 * @example
 * import { switchSizes } from '@allxsmith/bestax-bulma';
 *
 * type SwitchSize = (typeof switchSizes)[number];
 */
export const switchSizes = ['small', 'normal', 'medium', 'large'] as const;

/**
 * Props for the Switch component.
 * @helperProps Helper props go on the outer `<label>`, with `className`. The
 * other attributes go on the `<input>`.
 * @extraProp {boolean} [checked] - Controlled checked state.
 * @extraProp {boolean} [defaultChecked=false] - Default checked state for uncontrolled usage.
 * @extraProp {boolean} [disabled=false] - Whether the switch is disabled.
 * @extraProp {string} [className] - Additional CSS classes.
 * @extraProp {(event: React.ChangeEvent<HTMLInputElement>) => void} [onChange] - Callback when switch state changes.
 * @extraProp {React.Ref<HTMLInputElement>} [ref] - Ref forwarded to the input element.
 */
export interface SwitchProps
  extends
    Omit<
      React.InputHTMLAttributes<HTMLInputElement>,
      'size' | 'type' | 'color'
    >,
    Omit<BulmaClassesProps, 'color' | 'backgroundColor' | 'size'> {
  /** Color variant for the switch. */
  color?: (typeof switchColors)[number] | undefined;
  /**
   * Size of the switch. A small one draws 18px tall and takes the rest of
   * its 24px target from a transparent band right below it, so leave it room
   * below: stacked flush on another switch or a control, it keeps the 18px.
   */
  size?: (typeof switchSizes)[number] | undefined;
  /** Use rounded switch style. */
  isRounded?: boolean;
  /**
   * Use thin switch style. With no text, a thin switch is only as tall as its
   * track and takes the rest of its 24px target from a transparent band right
   * below it, so leave it room below: stacked flush on another switch or a
   * control, it keeps the height it draws.
   */
  isThin?: boolean;
  /** Use outlined switch style. */
  isOutlined?: boolean;
  /** Right-to-left layout (label on left). */
  isRtl?: boolean;
  /** Color when the switch is in the off/passive state. */
  passiveType?: (typeof switchColors)[number];
  /** Text color helper. */
  textColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /** Label content for the switch. */
  children?: React.ReactNode;
  /**
   * Help or validation text under the switch. It describes the `<input>` through
   * `aria-describedby`, after any ids you pass there. With `color="danger"`,
   * or `messageColor="danger"` and no `color`, it's an error, so the input is
   * also marked `aria-invalid`. Pass `aria-invalid={false}` for a red switch that
   * isn't invalid.
   */
  message?: React.ReactNode;
  /** Bulma color for the message. */
  messageColor?: 'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';
  /**
   * The input's role. Unset, the input is a native checkbox, so a screen
   * reader announces the switch as a checkbox. Pass `"switch"` to have it
   * announced as a switch. The input's checked state still carries the value,
   * so `checked`, `onChange` and the form value work the same either way.
   */
  role?: React.AriaRole | undefined;
  /**
   * Ties the switch to one field of a form: `form.field(name)` from
   * `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write
   * your own. The form then holds `true` or `false`, a change and a blur reach
   * it, and the field's error shows as its `color` and `message`. It takes the
   * place of `name`, `checked` and `defaultChecked`. `value` stays yours.
   */
  bind?: FieldBinding<boolean | null | undefined> | undefined;
}

const SwitchControl = forwardRef<HTMLInputElement, SwitchProps>(
  (
    {
      color,
      size,
      isRounded,
      isThin,
      isOutlined,
      isRtl,
      passiveType,
      className,
      children,
      textColor,
      disabled: disabledProp,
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

    // Generate Bulma classes with prefix
    const switchClasses = usePrefixedClassNames('switch', {
      [`is-${color}`]: color && switchColors.includes(color),
      [`is-${size}`]: size && switchSizes.includes(size),
      'is-rounded': isRounded,
      'is-thin': isThin,
      'is-outlined': isOutlined,
      'is-rtl': isRtl,
      [`is-${passiveType}-passive`]:
        passiveType && switchColors.includes(passiveType),
    });

    // Combine prefixed Bulma classes with unprefixed user className and helper classes
    const labelClasses = classNames(
      switchClasses,
      bulmaHelperClasses,
      className
    );
    const checkClass = usePrefixedClassNames('check');
    const controlLabelClass = usePrefixedClassNames('control-label');

    return (
      <>
        <label className={labelClasses}>
          <input
            ref={ref}
            type="checkbox"
            disabled={disabled}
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
 * The `Switch` component provides a toggle switch for boolean on/off states.
 *
 * @function
 * @param {SwitchProps} props - Props for the Switch component.
 * @returns {JSX.Element} The rendered switch element.
 *
 * @example
 * // Basic switch
 * <Switch>Enable notifications</Switch>
 *
 * @example
 * // Colored and rounded switch
 * <Switch color="success" isRounded checked>
 *   Active
 * </Switch>
 *
 * @example
 * // Controlled switch
 * <Switch
 *   checked={isEnabled}
 *   onChange={(e) => setIsEnabled(e.target.checked)}
 * >
 *   Feature enabled
 * </Switch>
 */
export const Switch = bindable(SwitchControl, {
  empty: false,
  valueProp: 'checked',
  read: readChecked,
});

Switch.displayName = 'Switch';

export default Switch;
