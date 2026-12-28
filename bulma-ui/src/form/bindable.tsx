import React, { forwardRef, useEffect } from 'react';
import { warnOnce } from '../helpers/devWarnings';
import { useMergedRef } from '../helpers/mergeRefs';
import type { FieldBinding, FieldState } from './fieldBinding';

type Props = Record<string, unknown>;
type Handler = ((...args: unknown[]) => void) | undefined;

/** What a shape's `Holder` gets: the control, the props to give it, and its ref. Internal. */
export interface HolderProps<TProps> {
  control: React.ElementType;
  props: TProps;
  controlRef: React.Ref<unknown>;
}

/**
 * How a control takes a field: the few things that differ from one control
 * to the next, written beside the control they describe. Internal.
 */
export interface FieldShape {
  /** What the control shows with nothing in it. A function reads the control's own props. */
  empty: unknown;
  /**
   * The prop that holds the value.
   * @defaultValue 'value'
   */
  valueProp?: 'value' | 'checked' | 'files';
  /**
   * The handler that reports it.
   * @defaultValue 'onChange'
   */
  changeProp?: 'onChange' | 'onInput' | 'onFilesChange';
  /** Reads the new value from the handler's first argument, for a control that passes an event. */
  read?: (argument: never, props: never) => unknown;
  /** The control's `color` is the text color helper, or missing, so an error leaves it alone. */
  hasNoColor?: boolean;
  /**
   * The control's `aria-invalid` lands on a group or a plain `<div>`, which
   * ARIA doesn't support it on, so the field sets none. A function reads the
   * control's own props, for one where only some of its modes do.
   */
  hasNoInvalid?: boolean | ((props: never) => boolean);
  /** The control reads `bind` itself, and gets it with its other props. */
  readsBind?: boolean;
  /** The last word on the props, given the field's props and whether it has an error. */
  adjust?: (props: never, hasError: boolean) => object;
  /** Renders the control in its place, for one that has to keep something of its own while it's bound. */
  Holder?: React.ComponentType<HolderProps<never>>;
}

/** `event.target.value`, for a control that passes the input's own event. Internal. */
export const readText = (event: React.ChangeEvent<{ value: string }>) =>
  event.target.value;

/** `event.target.checked`, for one that holds a boolean. Internal. */
export const readChecked = (event: React.ChangeEvent<{ checked: boolean }>) =>
  event.target.checked;

/** Whether a picker is `inline`, with no input to mark invalid. Internal. */
export const isInline = ({ inline }: { inline?: boolean | undefined }) =>
  !!inline;

/** The control's props with a field's over them. */
function fieldProps(props: Props, field: FieldState, shape: FieldShape): Props {
  const { valueProp = 'value', changeProp = 'onChange', read, empty } = shape;
  const { onBlur } = props as { onBlur?: Handler };
  const onChange = props[changeProp] as Handler;
  const hasError =
    field.error !== undefined && field.error !== null && field.error !== false;
  const says = hasError && field.error !== true && field.error !== '';
  // A red control with a `message` marks itself invalid (#2917). With no error
  // in the field the red is only the caller's look, so it says so, unless the
  // caller has set `aria-invalid`.
  const { hasNoInvalid } = shape;
  const takesInvalid = !(typeof hasNoInvalid === 'function'
    ? (hasNoInvalid as (props: Props) => boolean)(props)
    : hasNoInvalid);
  const isRedButValid =
    takesInvalid &&
    !hasError &&
    !!props.message &&
    props['aria-invalid'] === undefined &&
    [props.color, props.inputColor, props.messageColor].includes('danger');

  const { defaultValue: _value, defaultChecked: _checked, ...own } = props;
  return {
    ...own,
    name: field.name,
    [valueProp]:
      field.value ??
      (typeof empty === 'function'
        ? (empty as (props: Props) => unknown)(props)
        : empty),
    // The caller's own handlers run before the field's.
    [changeProp]: (...args: unknown[]) => {
      onChange?.(...args);
      field.setValue(
        read
          ? (read as (argument: unknown, props: Props) => unknown)(
              args[0],
              props
            )
          : args[0]
      );
    },
    onBlur: (...args: unknown[]) => {
      onBlur?.(...args);
      field.onBlur?.();
    },
    disabled: field.disabled ?? props.disabled,
    ...(isRedButValid && { 'aria-invalid': false }),
    ...(hasError && takesInvalid && { 'aria-invalid': true }),
    ...(hasError && !shape.hasNoColor && { color: 'danger' }),
    ...(says && { message: field.error, messageColor: 'danger' }),
  };
}

/** Props a field takes the place of, whichever control it's bound to. */
const OWNED = ['name', 'defaultValue', 'defaultChecked'];

/** One control while it's bound: the field's props, and the refs merged. */
function Bound({
  control: Control,
  props,
  field,
  shape,
  forwardedRef,
}: {
  control: React.ElementType;
  props: Props;
  field: FieldState;
  shape: FieldShape;
  forwardedRef: React.ForwardedRef<unknown>;
}) {
  const ref = useMergedRef<unknown>(field.ref, forwardedRef);
  const ignored = [...OWNED, shape.valueProp ?? 'value']
    .filter(prop => props[prop] !== undefined)
    .join(', ');
  useEffect(() => {
    if (ignored) {
      warnOnce(
        `bind:${ignored}`,
        `[bestax-bulma] A control was given ${ignored} beside \`bind\`. The ` +
          'field it is bound to holds those, so they do nothing here. Give ' +
          'the field its value in the form instead.'
      );
    }
  }, [ignored]);
  const { adjust, Holder } = shape;
  const bound = fieldProps(props, field, shape);
  const given = adjust
    ? {
        ...bound,
        ...adjust(bound as never, bound['aria-invalid'] === true),
      }
    : bound;
  return Holder ? (
    <Holder control={Control} props={given as never} controlRef={ref} />
  ) : (
    <Control {...given} ref={ref} />
  );
}

/**
 * Gives a form control its `bind` prop, which ties it to a field of a form.
 * It returns the control with the same type, so the control's props interface
 * declares `bind` itself, with what its value may be:
 *
 * `bind?: FieldBinding<string | null | undefined> | undefined;`
 *
 * Without `bind` the control renders as it always has. With it, the field
 * says what the control holds and what's wrong with it, and `name`, `value`
 * and `defaultValue` are the field's. The control never sees `bind`, unless
 * its shape says it reads it.
 *
 * The control is the inner component, so its hooks run the same whether it's
 * bound or not. Set `displayName` on what this returns. Internal.
 */
export function bindable<TControl extends React.ElementType>(
  control: TControl,
  shape: FieldShape
): TControl & { displayName?: string | undefined } {
  const Control = control as React.ElementType;
  return forwardRef<unknown, { bind?: FieldBinding | undefined } & Props>(
    function Bindable({ bind: binding, ...props }, ref) {
      const bind = binding as FieldBinding | undefined;
      if (!bind) return <Control {...props} ref={ref} />;
      return bind.connect(
        field => (
          <Bound
            control={Control}
            props={shape.readsBind ? { ...props, bind } : props}
            field={field}
            shape={shape}
            forwardedRef={ref}
          />
        ),
        { disabled: props.disabled as boolean | undefined }
      );
    }
  ) as unknown as TControl;
}
