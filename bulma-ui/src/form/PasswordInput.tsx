import React, { forwardRef } from 'react';
import { warnOnce } from '../helpers/devWarnings';
import { Field, FieldProps } from './Field';
import { Control, ControlBaseProps } from './Control';
import { PasswordInputBase, PasswordInputBaseProps } from './PasswordInputBase';
import {
  useInsideField,
  useInsideControl,
  rendersOwnField,
  rendersOwnControl,
} from './FormContext';
import { useAutoLabelId } from './useAutoLabelId';
import { fieldInvalid, useFieldMessage } from './useFieldMessage';
import { bindable, readText } from './bindable';
import type { FieldBinding } from './fieldBinding';

/**
 * Props for the PasswordInput component: PasswordInputBase's, plus Input's
 * Field and Control props, except the right icon, whose place the toggle
 * takes. Inside an existing `Control` it renders no `Control` of its own, so
 * its Control-level props do nothing there and warn in development; set them
 * on that `Control` instead. Inside an outer `Field`, or a `Control` with no
 * `Field` around it, it renders no `Field` of its own either. The exception
 * is `label`, `message`, `horizontal` or `fieldClassName` in that bare
 * `Control`: it keeps a `Field` for them, nested in the `.control`, and warns
 * in development. Wrap the `Control` in a `Field` instead, and set the
 * `label`, `horizontal` and class name on that `Field`.
 *
 * @helperProps Helper props go on the `.password-input-container` `<div>`, with
 * `className` and `style`, so they move and size the field and its toggle
 * together, except that the background and text helpers go on the
 * `<input>`, since Bulma's `.input` sets its own background and font. The
 * other attributes go on the `<input>` too.
 * @extraProp {string} [autoComplete="current-password"] - Tells the browser and password managers this is an existing password. Pass `"new-password"` where the user makes one up, on a sign-up or change-password form.
 * @extraProp {boolean} [spellCheck=false] - Off, so a browser's spellcheck never sees the password once it shows.
 * @extraProp {string} [autoCorrect="off"] - Off, so a phone's keyboard doesn't change what's typed.
 * @extraProp {string} [autoCapitalize="none"] - Off, so a phone's keyboard doesn't capitalize the first letter.
 * @extraProp {string} [value] - The password, controlled. React writes a controlled input's value into its `value` attribute, as it does on any input, so the password sits in the page's markup. Uncontrolled, read with `FormData`, the field never puts what's typed there.
 * @extraProp {React.Ref<HTMLInputElement>} [ref] - Ref forwarded to the `<input>`.
 * @extraProp {React.FocusEventHandler<HTMLInputElement>} [onFocus] - Called once, as focus comes into the control from outside it, and not as it moves between its parts: the field and its show/hide button.
 * @extraProp {React.FocusEventHandler<HTMLInputElement>} [onBlur] - Called once, as focus leaves the control as a whole, and not as it moves between its parts: the field and its show/hide button.
 */
export interface PasswordInputProps extends PasswordInputBaseProps {
  /** Field label. Automatically associated with the input via `htmlFor`, using your `id` when provided, otherwise a generated one. Dropped inside an outer `Field`, whose own label associates instead when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`) and you set no `id` here. */
  label?: React.ReactNode;
  /** Size for the label. */
  labelSize?: FieldProps['labelSize'];
  /** Props for the label element when the component renders its own `Field`; dropped inside an outer `Field` (use that `Field`'s `labelProps` instead). An explicit `htmlFor` key, even `undefined`, overrides the automatic association and no id is generated. */
  labelProps?: FieldProps['labelProps'];
  /** Horizontal field layout. */
  horizontal?: boolean;
  /**
   * Icon props for the left icon.
   * Bulma gives control icons `pointer-events: none`, so a clickable node here
   * never receives a click.
   */
  iconLeft?: ControlBaseProps['iconLeft'];
  /** Shortcut for the left icon's name. */
  iconLeftName?: string;
  /** Shortcut for the left icon's size. */
  iconLeftSize?: ControlBaseProps['iconLeftSize'];
  /** Force the left icon container. */
  hasIconsLeft?: boolean;
  /**
   * Shows a loading spinner on the `Control` it renders, at the edge the
   * toggle uses, so the toggle isn't drawn meanwhile, and a shown password is
   * hidden until it's back. Inside your own
   * `Control` it renders none, so this draws nothing and warns in
   * development; set `isLoading` on that `Control`, which hides the toggle
   * too.
   * The spinner is only drawn, so a screen reader hears nothing of it. Say
   * that the field is loading in its `message` as well, such as
   * `message="Loading…"`, which describes the input, so a screen reader
   * reads it when the field takes focus.
   * A load that starts while the user is in the field, such as a search as
   * they type, isn't reliably heard without a live region, such as a
   * `role="status"` element.
   */
  isLoading?: boolean;
  /** Expand the control. */
  isExpanded?: boolean;
  /** Control size. */
  controlSize?: ControlBaseProps['size'];
  /**
   * Help or validation text under the input. It describes the input through
   * `aria-describedby`, after any ids you pass there.
   * With `color="danger"`, or `messageColor="danger"` and no `color`, it's an
   * error, so the input is also marked `aria-invalid`. Pass
   * `aria-invalid={false}` for a red field that isn't invalid.
   */
  message?: React.ReactNode;
  /** Bulma color for the message. */
  messageColor?: 'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';
  /** Additional CSS classes for the Field. */
  fieldClassName?: string;
  /** Additional CSS classes for the Control. */
  controlClassName?: string;
  /** Not offered: the toggle takes the right icon's place. Warns in development if passed. @internal */
  iconRight?: never;
  /** Not offered, as `iconRight`. @internal */
  iconRightName?: never;
  /** Not offered, as `iconRight`. @internal */
  iconRightSize?: never;
  /** Not offered, as `iconRight`. @internal */
  hasIconsRight?: never;
  /**
   * Ties the input to one field of a form: `form.field(name)` from
   * `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write
   * your own. The form then holds the password, a change and a blur reach it,
   * and the field's error shows as its `color` and `message`. It takes the
   * place of `name`, `value` and `defaultValue`.
   */
  bind?: FieldBinding<string | null | undefined> | undefined;
}

/** The right-icon props, which the toggle's place leaves no room for. */
const RIGHT_ICON_PROPS = [
  'iconRight',
  'iconRightName',
  'iconRightSize',
  'hasIconsRight',
] as const;

const PasswordInputControl = forwardRef<HTMLInputElement, PasswordInputProps>(
  (props, ref) => {
    const {
      // Field props
      label,
      labelSize,
      labelProps,
      horizontal,
      // Control props
      iconLeft,
      iconLeftName,
      iconLeftSize,
      hasIconsLeft,
      isLoading,
      isExpanded,
      controlSize,
      // Message props
      message,
      messageColor,
      // Container class overrides
      fieldClassName,
      controlClassName,
      // Not offered, and not passed on
      iconRight: _iconRight,
      iconRightName: _iconRightName,
      iconRightSize: _iconRightSize,
      hasIconsRight: _hasIconsRight,
      // Everything else goes to the base
      ...baseProps
    } = props;

    const rightIcon = RIGHT_ICON_PROPS.filter(prop => props[prop]);
    if (rightIcon.length > 0) {
      const names = rightIcon.join(' ');
      warnOnce(
        `PasswordInput:right-icon:${names}`,
        `[bestax-bulma] <PasswordInput ${names}> draws no right icon: the ` +
          `visibility toggle sits at that edge. Leave ` +
          `${rightIcon.length > 1 ? 'them' : 'it'} out, or use a left icon.`
      );
    }

    const insideField = useInsideField();
    const insideControl = useInsideControl();
    const ownField = rendersOwnField('PasswordInput', {
      insideField,
      insideControl,
      label,
      message,
      horizontal,
      fieldClassName,
    });
    const ownControl = rendersOwnControl('PasswordInput', {
      insideControl,
      isLoading,
      iconLeft,
      iconLeftName,
      iconLeftSize,
      hasIconsLeft,
      isExpanded,
      controlSize,
      controlClassName,
    });
    const { controlId, fieldLabelProps } = useAutoLabelId({
      label,
      id: baseProps.id,
      labelProps,
      rendersLabel: ownField,
    });
    const { messageEl, describedBy } = useFieldMessage(
      message,
      messageColor,
      baseProps['aria-describedby']
    );

    // The base hides its toggle while the Control it sits in is loading,
    // whether that is the one rendered below or an enclosing one.
    let content: React.ReactNode = (
      <PasswordInputBase
        ref={ref}
        {...baseProps}
        id={controlId}
        aria-describedby={describedBy}
        aria-invalid={fieldInvalid(
          message,
          baseProps.color,
          messageColor,
          baseProps['aria-invalid']
        )}
      />
    );

    if (ownControl) {
      content = (
        <Control
          iconLeft={iconLeft}
          iconLeftName={iconLeftName}
          iconLeftSize={iconLeftSize}
          hasIconsLeft={hasIconsLeft}
          isLoading={isLoading}
          isExpanded={isExpanded}
          size={controlSize}
          className={controlClassName}
        >
          {content}
        </Control>
      );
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
 * The `PasswordInput` component is a password field with a button inside it that shows what was typed.
 *
 * By default the button is an eye named "Show password" that reports
 * whether the password shows with `aria-pressed`; `variant="text"` makes it
 * the words "Show" and "Hide". The field asks for
 * `autocomplete="current-password"` and no spellcheck, and hides the
 * password again when its form submits.
 *
 * @function
 * @param {PasswordInputProps} props - Props for PasswordInput.
 * @returns {JSX.Element} The composed field element.
 *
 * @example
 * <PasswordInput label="Password" />
 *
 * @example
 * <PasswordInput label="New password" autoComplete="new-password" variant="text" />
 */
export const PasswordInput = bindable(PasswordInputControl, {
  empty: '',
  read: readText,
});

PasswordInput.displayName = 'PasswordInput';

export default PasswordInput;
