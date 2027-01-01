import React, {
  forwardRef,
  useCallback,
  useMemo,
  useReducer,
  useRef,
} from 'react';
import { classNames, usePrefixedClassNames } from '../helpers/classNames';
import { withSubComponents } from '../helpers/withSubComponents';
import { useBulmaClasses, BulmaClassesProps } from '../helpers/useBulmaClasses';
import { useMergedRef } from '../helpers/mergeRefs';
import { useFormReset } from '../helpers/useFormReset';
import { useControlled } from '../helpers/useControlled';
import {
  useInsideField,
  useInsideControl,
  rendersOwnField,
  rendersOwnControl,
  CheckboxesProvider,
  FieldsetDisabledProvider,
  useFieldsetDisabled,
  CheckboxesGroupContextValue,
} from './FormContext';
import { Field } from './Field';
import { Control } from './Control';
import { FormFieldProps } from './fieldProps';
import { useAutoLabelledBy } from './useAutoLabelId';
import { Checkbox } from './Checkbox';
import { GroupFieldset } from './groupFieldset';
import { useFieldMessage } from './useFieldMessage';
import { useChoiceGroupFocus } from './useChoiceGroupFocus';
import { bindable } from './bindable';
import type { FieldBinding } from './fieldBinding';

/**
 * Props for the Checkboxes component.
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
export interface CheckboxesProps
  extends Omit<BulmaClassesProps, 'color'>, FormFieldProps {
  /** Field label naming the whole group. Automatically associated via `aria-labelledby` on the `role="group"` wrapper — uses your `labelProps.id` when provided, otherwise a generated one. Dropped inside an outer `Field`, whose own label names the group instead through `aria-labelledby` when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`). An `aria-label` or `aria-labelledby` you set on the group wins over either label, which still renders but no longer names it. An `aria-labelledby` key counts even when undefined, since it is spread over the group's own. */
  label?: React.ReactNode;
  /** Props for the label element. An explicit `id` here is used as the `aria-labelledby` target instead of a generated one; any `htmlFor` is ignored (a group label names the group, never a single control). */
  labelProps?: React.LabelHTMLAttributes<HTMLLabelElement> & {
    [key: string]: unknown;
  };
  /** Additional CSS classes to apply. */
  className?: string | undefined;
  /** Form field name shared by every Checkbox in the group (via context). */
  name?: string | undefined;
  /** Currently-selected values (controlled mode). */
  value?: string[] | undefined;
  /**
   * Initial selected values (uncontrolled mode). A reset of the control's form
   * puts the value back to this, and calls `onChange` with it when that changes
   * the value. A `value` you hold is left as it is, and `onChange` isn't
   * called. With no `defaultValue`, the boxes go back to their own
   * `defaultChecked`.
   */
  defaultValue?: string[] | undefined;
  /**
   * Fires when the selection changes; receives the new array. Passed without
   * `value` or `defaultValue`, it still has the group manage the selection,
   * starting from the checkboxes' own `defaultChecked`: a box that starts
   * checked stays checked when another is clicked, and the first array holds
   * it.
   */
  onChange?: ((values: string[]) => void) | undefined;
  /**
   * Disables every box in the group, the way a disabled `Fieldset` does:
   * each takes it as the default for its own `disabled`, so one given
   * `disabled={false}` stays enabled. Unset, the group follows a disabled
   * `Fieldset` around it, and `false` keeps its boxes enabled inside one,
   * though the browser still disables them there. With `as="fieldset"` the
   * `<fieldset>` gets the native attribute too, and the browser then
   * disables every box whatever its own prop says.
   */
  disabled?: boolean | undefined;
  /**
   * Fires when focus comes into the group from outside it, once, and not as
   * it moves from one box to the next. The event's `target` is the box
   * that took focus.
   */
  onFocus?:
    React.FocusEventHandler<HTMLDivElement | HTMLFieldSetElement> | undefined;
  /**
   * Fires when focus leaves the group as a whole, once, and not as it moves
   * from one box to the next. The event's `target` is the box that
   * lost focus.
   * While this or `onFocus` is set, the group cancels the mouse press on a
   * box's label, which would otherwise take focus off the group before
   * the click puts it on that box, so a click from one box to the next
   * fires neither. A drag can't start a text selection on a label then.
   */
  onBlur?:
    React.FocusEventHandler<HTMLDivElement | HTMLFieldSetElement> | undefined;
  /** Checkbox elements to render in the group. */
  children?: React.ReactNode;
  /**
   * The element the group renders as. With `fieldset` it's a native
   * `<fieldset>`. Where the group renders a `Field` of its own, that `Field`
   * is the `<fieldset>` and the `label` is its `<legend>`, in the label
   * column when `horizontal`, so the legend names the group with no ids to
   * wire. Your other attributes then go on the `<fieldset>`, while
   * `className` and the helper props stay on the box that lays out the
   * checkboxes. Inside an outer `Field` there's no legend: the group element
   * itself is the `<fieldset>`, named by that `Field`'s label as before.
   * `div`, the default, renders the group as it always has.
   * @defaultValue 'div'
   */
  as?: 'div' | 'fieldset' | undefined;
  /**
   * Ties the group to one field of a form: `form.field(name)` from
   * `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write
   * your own. The form then holds an array of the checked boxes' values, in the
   * order they were checked, a change and a blur reach it, and the field's
   * error shows as its `message`. It takes the place of `name`, `value` and
   * `defaultValue`.
   */
  bind?: FieldBinding<string[] | null | undefined> | undefined;
}

/**
 * The `Checkboxes` component wraps multiple `Checkbox` components in a Bulma-styled group.
 *
 * @function
 * @param {CheckboxesProps} props - Props for the Checkboxes component.
 * @returns {JSX.Element} The rendered checkboxes group.
 * @see {@link https://bulma.io/documentation/form/checkbox/#grouped-checkboxes | Bulma Checkboxes documentation}
 *
 * @example
 * // Controlled
 * const [tags, setTags] = useState(['react']);
 * <Checkboxes name="tags" value={tags} onChange={setTags}>
 *   <Checkbox value="react">React</Checkbox>
 *   <Checkbox value="vue">Vue</Checkbox>
 *   <Checkbox value="angular">Angular</Checkbox>
 * </Checkboxes>
 *
 * @example
 * // Uncontrolled
 * <Checkboxes name="tags" defaultValue={['react', 'vue']}>
 *   <Checkbox value="react">React</Checkbox>
 *   <Checkbox value="vue">Vue</Checkbox>
 *   <Checkbox value="angular">Angular</Checkbox>
 * </Checkboxes>
 */
const CheckboxesComponent = forwardRef<
  HTMLDivElement | HTMLFieldSetElement,
  CheckboxesProps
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
    const ownField = rendersOwnField('Checkboxes', {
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

    const mainClass = usePrefixedClassNames('checkboxes');
    const wrapperClass = classNames(mainClass, bulmaHelperClasses, className);

    const { messageEl, describedBy } = useFieldMessage(
      message,
      messageColor,
      (props as React.AriaAttributes)['aria-describedby']
    );

    const groupActive =
      value !== undefined ||
      defaultValue !== undefined ||
      onChange !== undefined;

    const [currentValue, setOwnValue] = useControlled<string[] | undefined>(
      value,
      defaultValue
    );

    const handleChange = useCallback(
      (newValues: string[]) => {
        setOwnValue(newValues);
        onChange?.(newValues);
      },
      [setOwnValue, onChange]
    );

    // A group given only `onChange` holds no value until its first change. The
    // choices register the values they start checked with, so that change
    // starts from what was checked rather than from an empty array. A ref, not
    // state: nothing renders from it.
    const startingRef = useRef(new Map<object, string>());
    const registerChecked = useCallback((checkedValue: string) => {
      const key = {};
      startingRef.current.set(key, checkedValue);
      return () => {
        startingRef.current.delete(key);
      };
    }, []);
    const startingValue = useCallback(
      () => Array.from(new Set(startingRef.current.values())),
      []
    );

    // A reset of the form puts the choices back. The browser has by then put
    // each box back to how it rendered first, so the group goes back to
    // `defaultValue`, and a group with none to holding no value, where the
    // boxes show their own `defaultChecked`. A held value stays as its owner
    // has it. Rendering again puts the boxes back in step with the value
    // either way.
    const boxRef = useRef<HTMLDivElement | HTMLFieldSetElement>(null);
    const groupRef = useMergedRef<HTMLDivElement | HTMLFieldSetElement>(
      boxRef,
      ref
    );
    const [resets, renderAgain] = useReducer((count: number) => count + 1, 0);
    useFormReset(boxRef, () => {
      if (!groupActive) return;
      renderAgain();
      if (value !== undefined) return;
      const back = defaultValue ?? startingValue();
      const shown = currentValue ?? startingValue();
      setOwnValue(defaultValue);
      if (back.length !== shown.length || back.some(v => !shown.includes(v))) {
        onChange?.(back);
      }
    });

    const ctx = useMemo<CheckboxesGroupContextValue>(
      () => ({
        name,
        ...(groupActive
          ? {
              value: currentValue,
              onChange: handleChange,
              registerChecked,
              startingValue,
            }
          : {}),
      }),
      // A new context after a reset, so every box renders again.
      // eslint-disable-next-line react-hooks/exhaustive-deps -- `resets`
      [
        name,
        groupActive,
        currentValue,
        handleChange,
        registerChecked,
        startingValue,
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
    };

    const choices = (
      <CheckboxesProvider value={ctx}>
        <FieldsetDisabledProvider value={disabled}>
          {children}
        </FieldsetDisabledProvider>
      </CheckboxesProvider>
    );
    // A fieldset is a group already, so it takes no role of its own.
    const Group = asFieldset ? 'fieldset' : 'div';
    const checkboxesElement = fieldsetField ? (
      <div ref={boxRef as React.Ref<HTMLDivElement>} className={wrapperClass}>
        {choices}
      </div>
    ) : (
      <Group
        // One ref for either element: the caller's holds whichever renders.
        ref={groupRef as React.Ref<HTMLDivElement & HTMLFieldSetElement>}
        className={wrapperClass}
        role={asFieldset ? undefined : 'group'}
        aria-labelledby={ariaLabelledBy}
        {...groupAttributes}
      >
        {choices}
      </Group>
    );

    let content = checkboxesElement;

    if (rendersOwnControl('Checkboxes', { insideControl })) {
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

export const Checkboxes = withSubComponents(
  bindable(CheckboxesComponent, {
    empty: [],
    hasNoColor: true,
    hasNoInvalid: true,
  }),
  { Checkbox },
  'Checkboxes'
);

export default Checkboxes;
