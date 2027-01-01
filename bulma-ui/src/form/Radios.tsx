import React, {
  forwardRef,
  useCallback,
  useId,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import { classNames, usePrefixedClassNames } from '../helpers/classNames';
import { withSubComponents } from '../helpers/withSubComponents';
import { useBulmaClasses, BulmaClassesProps } from '../helpers/useBulmaClasses';
import { useMergedRef } from '../helpers/mergeRefs';
import { useFormReset } from '../helpers/useFormReset';
import {
  useInsideField,
  useInsideControl,
  rendersOwnField,
  rendersOwnControl,
  RadiosProvider,
  FieldsetDisabledProvider,
  useFieldsetDisabled,
  RadiosGroupContextValue,
} from './FormContext';
import { Field } from './Field';
import { Control } from './Control';
import { FormFieldProps } from './fieldProps';
import { useAutoLabelledBy } from './useAutoLabelId';
import { Radio } from './Radio';
import { GroupFieldset } from './groupFieldset';
import { fieldInvalid, useFieldMessage } from './useFieldMessage';
import { useChoiceGroupFocus } from './useChoiceGroupFocus';
import { bindable } from './bindable';
import type { FieldBinding } from './fieldBinding';

/**
 * Props for the Radios component.
 * Inside an existing `Control` it renders no `Control` of its own. Inside an
 * outer `Field`, or a `Control` with no `Field` around it, it renders no
 * `Field` of its own either. The exception is `label`, `message`, `horizontal`
 * or `fieldClassName` in that bare `Control`: it keeps a `Field` for them,
 * nested in the `.control`, and warns in development. Wrap the `Control` in a
 * `Field` instead, and set the `label`, `horizontal` and class name on that
 * `Field`.
 *
 * @extraProp {React.Ref<HTMLDivElement | HTMLFieldSetElement>} [ref] - Ref forwarded to the group element: the `<div>`, or the `<fieldset>` with `as="fieldset"`.
 */
export interface RadiosProps
  extends Omit<BulmaClassesProps, 'color'>, FormFieldProps {
  /** Field label naming the whole group. Automatically associated via `aria-labelledby` on the `role="radiogroup"` wrapper — uses your `labelProps.id` when provided, otherwise a generated one. Dropped inside an outer `Field`, whose own label names the group instead through `aria-labelledby` when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`). An `aria-label` or `aria-labelledby` you set on the group wins over either label, which still renders but no longer names it. An `aria-labelledby` key counts even when undefined, since it is spread over the group's own. */
  label?: React.ReactNode;
  /** Props for the label element. An explicit `id` here is used as the `aria-labelledby` target instead of a generated one; any `htmlFor` is ignored (a group label names the group, never a single control). */
  labelProps?: React.LabelHTMLAttributes<HTMLLabelElement> & {
    [key: string]: unknown;
  };
  /** Additional CSS classes to apply. */
  className?: string | undefined;
  /**
   * Form field name shared by every Radio in the group (via context). Without
   * one, the group generates a name, since a browser groups radios by their
   * name: that's what makes them one Tab stop the arrow keys move through,
   * with one checked at a time. A checked radio is then sent with a form
   * under the generated name, so pass `name` to choose the key it's sent
   * under. A generated name comes from React's `useId`, which repeats across
   * React roots, so on a page with more than one, pass `name` or give each
   * root an `identifierPrefix`. A `name` on a single Radio still wins for
   * that Radio.
   */
  name?: string | undefined;
  /** Currently-selected value (controlled mode). */
  value?: string | undefined;
  /**
   * Initial selected value (uncontrolled mode). A reset of the group's form
   * puts the choice back to this, and calls `onChange` with it when that
   * changes the choice. With no
   * `defaultValue` the radios go back to their own `defaultChecked`, and
   * `onChange`, which takes a radio's value, isn't called unless a radio is
   * picked again. A `value` you hold is left as it is, and `onChange` isn't
   * called.
   */
  defaultValue?: string | undefined;
  /**
   * Fires when the selection changes; receives the value picked. Passed
   * without `value` or `defaultValue`, it still has the group manage the
   * selection, starting from the radio with `defaultChecked`.
   */
  onChange?: ((value: string) => void) | undefined;
  /**
   * Disables every radio in the group, the way a disabled `Fieldset` does:
   * each takes it as the default for its own `disabled`, so one given
   * `disabled={false}` stays enabled. Unset, the group follows a disabled
   * `Fieldset` around it, and `false` keeps its radios enabled inside one,
   * though the browser still disables them there. With `as="fieldset"` the
   * `<fieldset>` gets the native attribute too, and the browser then
   * disables every radio whatever its own prop says.
   */
  disabled?: boolean | undefined;
  /**
   * Fires when focus comes into the group from outside it, once, and not as
   * it moves from one radio to the next. The event's `target` is the radio
   * that took focus.
   */
  onFocus?:
    React.FocusEventHandler<HTMLDivElement | HTMLFieldSetElement> | undefined;
  /**
   * Fires when focus leaves the group as a whole, once, and not as it moves
   * from one radio to the next, as an arrow key moves it. The event's `target` is the radio that
   * lost focus.
   * While this or `onFocus` is set, the group cancels the mouse press on a
   * radio's label, which would otherwise take focus off the group before
   * the click puts it on that radio, so a click from one radio to the next
   * fires neither. A drag can't start a text selection on a label then.
   */
  onBlur?:
    React.FocusEventHandler<HTMLDivElement | HTMLFieldSetElement> | undefined;
  /** Radio elements to render in the group. */
  children: React.ReactNode;
  /**
   * The element the group renders as. With `fieldset` it's a native
   * `<fieldset>` that keeps `role="radiogroup"`. Where the group renders a
   * `Field` of its own, that `Field` is the `<fieldset>` and the `label` is
   * its `<legend>`, in the label column when `horizontal`, so the legend names
   * the group with no ids to wire. Your other attributes then go on the
   * `<fieldset>`, while `className` and the helper props stay on the box that
   * lays out the radios. Inside an outer `Field` there's no legend: the group
   * element itself is the `<fieldset>`, named by that `Field`'s label as
   * before. `div`, the default, renders the group as it always has.
   * @defaultValue 'div'
   */
  as?: 'div' | 'fieldset' | undefined;
  /**
   * Ties the group to one field of a form: `form.field(name)` from
   * `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write
   * your own. The form then holds the picked radio's `value`, a change and a
   * blur reach it, and the field's error shows as its `message`. It takes the
   * place of `name`, `value` and `defaultValue`. One radio holds no field, so
   * bind the group.
   */
  bind?: FieldBinding<string | null | undefined> | undefined;
}

/**
 * The `Radios` component wraps multiple `Radio` components in a Bulma-styled group.
 *
 * @function
 * @param {RadiosProps} props - Props for the Radios component.
 * @returns {JSX.Element} The rendered radios group.
 * @see {@link https://bulma.io/documentation/form/radio/#grouped-radios | Bulma Radios documentation}
 *
 * @example
 * // Controlled
 * const [color, setColor] = useState('red');
 * <Radios name="color" value={color} onChange={setColor}>
 *   <Radio value="red">Red</Radio>
 *   <Radio value="green">Green</Radio>
 *   <Radio value="blue">Blue</Radio>
 * </Radios>
 *
 * @example
 * // Uncontrolled
 * <Radios name="color" defaultValue="red" onChange={v => console.log(v)}>
 *   <Radio value="red">Red</Radio>
 *   <Radio value="green">Green</Radio>
 * </Radios>
 */
const RadiosComponent = forwardRef<
  HTMLDivElement | HTMLFieldSetElement,
  RadiosProps
>(
  (
    {
      label,
      labelSize,
      labelProps,
      horizontal,
      message,
      messageColor,
      fieldClassName,
      name,
      value,
      defaultValue,
      onChange,
      children,
      className,
      as,
      disabled: disabledProp,
      onFocus,
      onBlur,
      ...props
    },
    ref
  ) => {
    const disabled = useFieldsetDisabled(disabledProp);
    // `onMouseDown` isn't a declared prop, but one passed anyway has always
    // reached the group element, so it still runs, ahead of the group's own.
    const focusHandlers = useChoiceGroupFocus(
      onFocus,
      onBlur,
      (props as { onMouseDown?: React.MouseEventHandler<HTMLElement> })
        .onMouseDown
    );
    const insideField = useInsideField();
    const insideControl = useInsideControl();
    const ownField = rendersOwnField('Radios', {
      insideField,
      insideControl,
      label,
      message,
      horizontal,
      fieldClassName,
    });
    // As a fieldset with a Field of its own, the group's label is its legend,
    // which names it with no id, so nothing points `aria-labelledby` at it.
    const asFieldset = as === 'fieldset';
    const fieldsetField = asFieldset && ownField;
    const { ariaLabelledBy, fieldLabelProps } = useAutoLabelledBy({
      label,
      labelProps,
      rendersLabel: ownField && !fieldsetField,
      callerProps: props,
    });
    const { bulmaHelperClasses, rest } = useBulmaClasses({
      ...props,
    });

    const mainClass = usePrefixedClassNames('radios');
    const wrapperClass = classNames(mainClass, bulmaHelperClasses, className);

    const { messageEl, describedBy } = useFieldMessage(
      message,
      messageColor,
      (props as React.AriaAttributes)['aria-describedby']
    );

    // The group is "active" (manages child selection) when the user opted in by
    // passing value, defaultValue, or onChange. Otherwise it's name-only and
    // children manage their own checked state (Stage 1 behavior). With only
    // onChange it holds no value until the first change, and the radios show
    // their own defaultChecked until then.
    const groupActive =
      value !== undefined ||
      defaultValue !== undefined ||
      onChange !== undefined;

    const [internalValue, setInternalValue] = useState<
      string | null | undefined
    >(defaultValue);
    const isControlled = value !== undefined;
    const currentValue = isControlled ? value : internalValue;

    const handleChange = useCallback(
      (newValue: string) => {
        if (!isControlled) setInternalValue(newValue);
        onChange?.(newValue);
      },
      [isControlled, onChange]
    );

    // A radio without a value, sharing the group's name, was picked, and the
    // browser unchecked the radio showing checked. A group with no value yet
    // holds `null`, which no radio's value matches, so React leaves that radio
    // unchecked instead of undoing the pick. A group that holds a value keeps
    // it, as it always has.
    const pickWithoutValue = useCallback(() => {
      setInternalValue(current => (current === undefined ? null : current));
    }, []);

    // A browser groups radios by name, so with none the radios would each be a
    // group of their own: a Tab stop each, and, unmanaged, any number checked.
    // The group names them itself when the caller gives no name. A name the
    // caller gives, even an empty one, keeps its meaning.
    const generatedName = useId();
    const groupName = name ?? generatedName;

    // A reset of the form puts the choice back. The browser has by then put
    // each radio back to how it rendered first, so the group goes back to
    // `defaultValue`, and a group with none to holding no value, where the
    // radios show their own `defaultChecked`. `onChange` takes a radio's
    // value, so it's called only when the reset lands on one. A held value
    // stays as its owner has it. Rendering again puts the radios back in step
    // with the value either way.
    const boxRef = useRef<HTMLDivElement | HTMLFieldSetElement>(null);
    const groupRef = useMergedRef<HTMLDivElement | HTMLFieldSetElement>(
      boxRef,
      ref
    );
    const [resets, renderAgain] = useReducer((count: number) => count + 1, 0);
    useFormReset(boxRef, () => {
      if (!groupActive) return;
      renderAgain();
      if (isControlled) return;
      setInternalValue(defaultValue);
      if (typeof defaultValue === 'string' && defaultValue !== internalValue) {
        onChange?.(defaultValue);
      }
    });

    const ctx = useMemo<RadiosGroupContextValue>(
      () => ({
        name: groupName,
        ...(groupActive
          ? { value: currentValue, onChange: handleChange, pickWithoutValue }
          : {}),
      }),
      // A new context after a reset, so every radio renders again.
      // eslint-disable-next-line react-hooks/exhaustive-deps -- `resets`
      [
        groupName,
        groupActive,
        currentValue,
        handleChange,
        pickWithoutValue,
        resets,
      ]
    );

    // The group's own attributes, which go on the group element: the box of
    // choices, or the `<fieldset>` around the `Field`'s markup. A `<div>` takes
    // no `disabled`, so only the fieldset gets the native attribute.
    const groupAttributes = {
      ...rest,
      ...focusHandlers,
      ...(asFieldset && { disabled: disabled || undefined }),
      'aria-describedby': describedBy,
      // `color` here is the text color helper, so only the message's counts.
      'aria-invalid': fieldInvalid(
        message,
        undefined,
        messageColor,
        (props as React.AriaAttributes)['aria-invalid']
      ),
    };

    const choices = (
      <RadiosProvider value={ctx}>
        <FieldsetDisabledProvider value={disabled}>
          {children}
        </FieldsetDisabledProvider>
      </RadiosProvider>
    );
    // ARIA in HTML allows `radiogroup` on a fieldset, so it keeps the role.
    const Group = asFieldset ? 'fieldset' : 'div';
    const radiosElement = fieldsetField ? (
      <div ref={boxRef as React.Ref<HTMLDivElement>} className={wrapperClass}>
        {choices}
      </div>
    ) : (
      <Group
        // One ref for either element: the caller's holds whichever renders.
        ref={groupRef as React.Ref<HTMLDivElement & HTMLFieldSetElement>}
        className={wrapperClass}
        role="radiogroup"
        aria-labelledby={ariaLabelledBy}
        {...groupAttributes}
      >
        {choices}
      </Group>
    );

    let content = radiosElement;

    if (rendersOwnControl('Radios', { insideControl })) {
      content = <Control>{content}</Control>;
    }

    if (fieldsetField) {
      return (
        <GroupFieldset
          label={label}
          labelSize={labelSize}
          labelProps={labelProps}
          horizontal={horizontal}
          fieldClassName={fieldClassName}
          role="radiogroup"
          groupRef={ref}
          attributes={groupAttributes}
          message={messageEl}
        >
          {content}
        </GroupFieldset>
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

export const Radios = withSubComponents(
  bindable(RadiosComponent, {
    empty: '',
    hasNoColor: true,
  }),
  { Radio },
  'Radios'
);

export default Radios;
