import React, { createContext, useContext } from 'react';
import { warnOnce } from '../helpers/devWarnings';
import { useClientLayoutEffect } from '../helpers/useClientLayoutEffect';
import type { ControlBaseProps } from './Control';

const FieldContext = createContext(false);
const ControlContext = createContext(false);

/**
 * Hook to detect if the component is inside a Field wrapper.
 * Form components use this to skip rendering their own Field.
 */
export const useInsideField = () => useContext(FieldContext);

/**
 * Hook to detect if the component is inside a Control wrapper.
 * Form components use this to skip rendering their own Control.
 */
export const useInsideControl = () => useContext(ControlContext);

/** Provider for Field context — used internally by Field component. */
export const FieldProvider = FieldContext.Provider;

/** Provider for Control context — used internally by Control component. */
export const ControlProvider = ControlContext.Provider;

const FieldsetDisabledContext = createContext(false);

/**
 * Works out a control's `disabled`: its own `disabled` prop when the caller set one, otherwise whether a disabled `Fieldset` holds it.
 *
 * A disabled `Fieldset` renders a `<fieldset disabled>`, and the browser
 * disables the native controls inside it on its own. This carries the same
 * state to what the browser doesn't reach: a widget that isn't a form
 * control, such as `Rate`'s stars and the time wheels, the `is-disabled`
 * classes that give a control its disabled look, and parts a disabled
 * control stops showing, such as a remove button. The library's form inputs
 * read it, so a component of yours that takes `disabled` and reads it follows
 * a disabled `Fieldset` the way they do.
 *
 * The prop wins whenever it isn't `undefined`, `false` included, so
 * `disabled={false}` keeps a control enabled inside a disabled Fieldset,
 * though the browser still disables any native control in it. Left
 * `undefined`, it's `true` inside a disabled Fieldset, its `message` and a
 * Fieldset inside a disabled one included, and `false` anywhere else. The
 * content of a Fieldset's `legend` reads the state from outside that
 * Fieldset, since the browser leaves the controls in a fieldset's first
 * legend enabled.
 *
 * It reads only bestax's `Fieldset`. A plain `<fieldset disabled>` tells it
 * nothing. A control with a native form element of its own, such as a
 * textarea, can ask that element when an event arrives, with
 * `element.matches(':disabled')`, which matches only a form element.
 *
 * @function
 * @param disabled - The control's own `disabled` prop, or `undefined` when the caller didn't set one.
 * @returns Whether the control is disabled.
 *
 * @example
 * function TopicTags({ disabled: disabledProp, topics, onRemove }: TopicTagsProps) {
 *   const disabled = useFieldsetDisabled(disabledProp);
 *   // Hide each tag's remove button while disabled.
 * }
 */
export const useFieldsetDisabled = (disabled: boolean | undefined): boolean => {
  const inherited = useContext(FieldsetDisabledContext);
  return disabled ?? inherited;
};

/** Provider for a Fieldset's disabled state, used internally by Fieldset. */
export const FieldsetDisabledProvider = FieldsetDisabledContext.Provider;

/** The wrapper props that change what its own `Field` renders. */
interface FieldShapingProps {
  /** Rendered as the `Field`'s label. */
  label?: React.ReactNode;
  /** Rendered as help text after the widget. */
  message?: React.ReactNode;
  /** Lays the `Field` out horizontally. */
  horizontal?: boolean;
  /** Set on the `Field` as its class. */
  fieldClassName?: string;
}

interface OwnFieldOptions extends FieldShapingProps {
  /** `useInsideField()` as the wrapper read it. */
  insideField: boolean;
  /** `useInsideControl()` as the wrapper read it. */
  insideControl: boolean;
}

// Each Field-shaping prop, with what takes its place on a `Field` the caller
// wraps around the `Control`. `message` needs nothing there, because the
// wrapper still renders it inside `Field > Control`. The other Field-level
// props (`labelSize`, `labelProps`, `messageColor`) change nothing unless a
// `label` or `message` renders, so on their own they keep no `Field`.
// `bare-control.test.tsx` holds this list to what each wrapper hands its
// `Field` and to which props change its markup, so a new Field-level prop
// fails there until it is sorted into one group or the other.
const FIELD_SHAPING: ReadonlyArray<
  [keyof FieldShapingProps, string | undefined]
> = [
  ['label', 'label'],
  ['message', undefined],
  ['horizontal', 'horizontal'],
  ['fieldClassName', 'className (for fieldClassName)'],
];

/** `a`, `a and b`, `a, b and c`. */
const listOf = (items: string[]): string =>
  items.length > 1
    ? `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
    : items[0];

/**
 * Whether a convenience form wrapper renders a `Field` of its own (#905).
 * Never inside an outer `Field`. Inside a `Control` with no `Field` around
 * it, a `Field` of its own would put a `.field` inside the `.control`, where
 * Bulma's control styles break (its icon rules are sibling selectors on the
 * input). So it renders one there only when a prop that shapes the `Field`'s
 * markup is set (`label`, `message`, `horizontal`, `fieldClassName`), keeping
 * the markup it always had, and warns in development that the fix is a
 * `Field` around that `Control`. A prop counts when it is truthy, the same
 * test that decides whether it changes the `Field`'s output.
 * Internal; not part of the public API.
 */
export const rendersOwnField = (
  component: string,
  options: OwnFieldOptions
): boolean => {
  if (options.insideField) return false;
  if (!options.insideControl) return true;
  const held = FIELD_SHAPING.filter(([prop]) => options[prop]);
  if (held.length === 0) return false;
  const names = held.map(([prop]) => prop);
  const moved = held
    .map(([, onField]) => onField)
    .filter((onField): onField is string => onField !== undefined);
  warnOnce(
    `${component}:Field-in-bare-Control:${names.join('+')}`,
    `[bestax-bulma] <${component} ${names.join(' ')}> inside a <Control> ` +
      `with no <Field> around it renders its own <Field> for ` +
      `${names.length > 1 ? 'those props' : 'that prop'}, which puts a ` +
      `.field inside the .control, a nesting Bulma's styles are not ` +
      `written for. Wrap the <Control> in a <Field> instead` +
      (moved.length > 0 ? `, and set ${listOf(moved)} on that <Field>.` : '.')
  );
  return true;
};

/** The props a convenience form wrapper hands its own `Control`. Internal. */
export interface ControlLevelProps {
  /** Shows the `Control`'s loading spinner. */
  isLoading?: boolean;
  /** The `Control`'s left icon. */
  iconLeft?: ControlBaseProps['iconLeft'];
  /** Shortcut for the left icon's name. */
  iconLeftName?: string;
  /** Shortcut for the left icon's size. */
  iconLeftSize?: ControlBaseProps['iconLeftSize'];
  /** The `Control`'s right icon. */
  iconRight?: ControlBaseProps['iconRight'];
  /** Shortcut for the right icon's name. */
  iconRightName?: string;
  /** Shortcut for the right icon's size. */
  iconRightSize?: ControlBaseProps['iconRightSize'];
  /** Reserves the `Control`'s left icon space. */
  hasIconsLeft?: boolean;
  /** Reserves the `Control`'s right icon space. */
  hasIconsRight?: boolean;
  /** Expands the `Control`. */
  isExpanded?: boolean;
  /** Set on the `Control` as its `size`. */
  controlSize?: ControlBaseProps['size'];
  /** Set on the `Control` as its class. */
  controlClassName?: string;
}

interface OwnControlOptions extends ControlLevelProps {
  /** `useInsideControl()` as the wrapper read it. */
  insideControl: boolean;
  /** A picker's `inline`, which renders no `Control` inside one or out. */
  inline?: boolean;
  /**
   * The left glyph the wrapper's own `Control` shows when the caller sets no
   * `iconLeftName`; read only then. `bare-control.test.tsx` reads that glyph
   * from what each wrapper hands its own `Control`, so a wrapper that gains
   * one fails there until it passes it here.
   */
  defaultIconLeftName?: string;
}

// Each Control-level prop, with what takes its place on the `Control` the
// caller wrapped around the wrapper. `bare-control.test.tsx` holds this to
// what each wrapper hands its own `Control`, so a new Control-level prop
// fails there until it is added here and passed to `rendersOwnControl`.
const ON_CONTROL: Record<keyof ControlLevelProps, string> = {
  isLoading: 'isLoading',
  iconLeft: 'iconLeft',
  iconLeftName: 'iconLeftName',
  iconLeftSize: 'iconLeftSize',
  iconRight: 'iconRight',
  iconRightName: 'iconRightName',
  iconRightSize: 'iconRightSize',
  hasIconsLeft: 'hasIconsLeft',
  hasIconsRight: 'hasIconsRight',
  isExpanded: 'isExpanded',
  controlSize: 'size (for controlSize)',
  controlClassName: 'className (for controlClassName)',
};

/**
 * Whether a convenience form wrapper renders a `Control` of its own (#921):
 * only outside one. Inside a `Control` it renders none, so the props it
 * would have handed its own do nothing there, and it warns in development,
 * naming them and saying to set them on that `Control`. An `inline` picker
 * renders none in either place, so it drops them inside a `Control` or not,
 * and its warning says so without pointing at a `Control`. A wrapper passes
 * only the props it hands its own `Control`, as the caller gave them, so a
 * default the wrapper fills in itself never warns. A prop counts when it is
 * truthy, since a falsy one would change nothing on a `Control` either.
 * `iconLeftSize` and `hasIconsLeft` show nothing on a `Control` without a
 * glyph, so when they move and the caller chose no left icon, the advice
 * names the wrapper's default glyph too, and following it draws what the
 * wrapper's own `Control` did.
 * Internal; not part of the public API.
 */
export const rendersOwnControl = (
  component: string,
  options: OwnControlOptions
): boolean => {
  if (!options.inline && !options.insideControl) return true;
  const held = (
    Object.keys(ON_CONTROL) as Array<keyof ControlLevelProps>
  ).filter(prop => options[prop]);
  if (held.length === 0) return false;
  const names = held.join(' ');
  const doNothing = held.length > 1 ? 'those props do' : 'that prop does';
  let message: string;
  if (options.inline) {
    message =
      `[bestax-bulma] <${component} inline ${names}> renders no <Control> ` +
      `in inline mode, inside a <Control> or not, so ${doNothing} ` +
      `nothing. Leave ${held.length > 1 ? 'them' : 'it'} out of an ` +
      `inline picker.`;
  } else {
    const toSet = held.map(prop => ON_CONTROL[prop]);
    const needsGlyph =
      (options.iconLeftSize || options.hasIconsLeft) &&
      !options.iconLeft &&
      options.iconLeftName === undefined &&
      options.defaultIconLeftName;
    if (needsGlyph) {
      toSet.push(
        `iconLeftName="${options.defaultIconLeftName}" (its default icon)`
      );
    }
    message =
      `[bestax-bulma] <${component} ${names}> inside a <Control> renders ` +
      `no <Control> of its own, so ${doNothing} nothing there. Set ` +
      `${listOf(toSet)} on that <Control> instead.`;
  }
  // Keyed by the message itself: the props named do not settle the advice
  // (an empty `iconLeftName` and an unset one name the same props), so two
  // calls that would advise differently must not share a key.
  warnOnce(message, message);
  return false;
};

const FieldLabelIdContext = createContext<string | undefined>(undefined);

/**
 * The id a labeled Field wants its single composed control to adopt (#495).
 * `undefined` outside a Field, in unlabeled/grouped/addons Fields, or when the
 * user took over the association with an explicit `labelProps.htmlFor`.
 * Consumed through `useFieldLabelTarget` by the single-control bases
 * (InputBase, SelectBase, TextAreaBase, and the date and time picker bases
 * unless inline, #968) and, through `useAutoLabelId`, by the convenience
 * inputs that render an input of their own (#939). Read it only through
 * those, which report what they take: a control that read it directly would
 * report nothing and lose its label (#1004), and
 * `__tests__/field-label-readers.test.ts` fails on one. Internal; not part of
 * the public API.
 */
export const useFieldLabelId = () => useContext(FieldLabelIdContext);

/** Provider for the Field label-target id — used internally by Field. */
export const FieldLabelIdProvider = FieldLabelIdContext.Provider;

const FieldLabelElementIdContext = createContext<string | undefined>(undefined);

/**
 * The id of a labeled Field's own `<label>`, for a group control (Radios,
 * Checkboxes, Rate, DateRangeInput and DateRangeInputBase, and an inline
 * DateInputBase, MultiDateInputBase, TimeInputBase or DateTimeInputBase) to point
 * `aria-labelledby` at, since a group cannot take the label's `htmlFor`
 * (#939, #1005). Set under the same conditions as
 * {@link useFieldLabelId}. Consumed through `useAutoLabelledBy`.
 * Internal; not part of the public API.
 */
export const useFieldLabelElementId = () =>
  useContext(FieldLabelElementIdContext);

/** Provider for the Field label's own id, used internally by Field. */
export const FieldLabelElementIdProvider = FieldLabelElementIdContext.Provider;

/** The nearest labeled Field's `<label>`, as {@link useFieldLabelFor} reads it. */
export interface FieldLabelFor {
  /** What the label's `htmlFor` points at, generated or the caller's. */
  htmlFor?: string;
  /** The id the label renders with, the caller's or a generated one, if any. */
  id?: string;
}

const FieldLabelForContext = createContext<FieldLabelFor>({});

/**
 * The nearest labeled Field's `<label>`: what it points `htmlFor` at, the id
 * it generated or the caller's own `labelProps.htmlFor`, and the id the label
 * renders with, if it has one. An unlabeled Field passes both through
 * together, so a control in the inner Field of a horizontal layout can tell
 * the outer label names it, and point at that label by its id, as a range
 * Slider's thumbs (#981) and Autocomplete's and Taginput's suggestion lists
 * (#998, #1082) do. The
 * `htmlFor` is only ever compared with a control's own id, never adopted, so
 * it hands out no id for a control. It keeps the generated id after the
 * label drops a `for` nothing took (#1004), which no control's id matches
 * then, so the value does not change under the content that reported it.
 * The `id` is set only while that label renders with it. Unlike
 * {@link useFieldLabelId}, it is set in a `grouped` or `hasAddons` Field
 * too, so a label wired by hand names the control its `for` picks in those
 * rows as well. Consumed through `useAutoLabelId`.
 * Internal; not part of the public API.
 */
export const useFieldLabelFor = () => useContext(FieldLabelForContext);

/** Provider for the Field label's `htmlFor` target and id, used internally by Field. */
export const FieldLabelForProvider = FieldLabelForContext.Provider;

/**
 * Records that one piece of a labeled Field's content took the label's
 * generated id, and returns the function that forgets it.
 */
type FieldLabelForReport = () => () => void;

const FieldLabelForReportContext = createContext<
  FieldLabelForReport | undefined
>(undefined);

/**
 * Tells the nearest labeled Field that this content took its generated id
 * while `takesFor` is true (#1004). Once the Field's content has mounted, its
 * label keeps the generated `for` only while something has said so, so the
 * label renders none over a group, a `Checkbox`, `Radio` or `Switch`, an
 * inner `Field`, an input with an `id` of its own, markup of your own, or
 * nothing at all. Anything that puts the id from {@link useFieldLabelId} on
 * an element has to say so, or the label drops the `for` that names it, and
 * content that takes no id has nothing to do. Set under the same conditions
 * as {@link useFieldLabelId}, so a label wired by hand and a `grouped` or
 * `hasAddons` Field hear nothing. It reports from a layout effect, which a
 * server never runs and a hydrating client runs only after its first render,
 * so that render writes the `for` the way the server did.
 * Internal; not part of the public API.
 */
export const useReportFieldLabelFor = (takesFor: boolean): void => {
  const report = useContext(FieldLabelForReportContext);
  useClientLayoutEffect(
    () => (takesFor ? report?.() : undefined),
    [report, takesFor]
  );
};

/** Provider for the labeled Field's report function, used internally by Field. */
export const FieldLabelForReportProvider = FieldLabelForReportContext.Provider;

/**
 * The id a control with one input of its own renders with: the caller's
 * `id` when one arrived, otherwise the one a labeled Field offers (#495),
 * unless it has no input to put it on (`hasInput: false`, as in an `inline`
 * picker). It also tells that Field when it took the Field's id, through
 * {@link useReportFieldLabelFor}, so the label keeps its `for` (#1004). Used
 * by the single-control bases. Internal; not part of the public API.
 */
export const useFieldLabelTarget = (
  id: string | undefined,
  hasInput = true
): string | undefined => {
  const fieldLabelId = useFieldLabelId();
  const target = id ?? (hasInput ? fieldLabelId : undefined);
  useReportFieldLabelFor(fieldLabelId !== undefined && target === fieldLabelId);
  return target;
};

/**
 * Shape of the Radios group context. The group provides:
 * - `name`: shared form field name, the caller's or, without one, a
 *   generated one, so the radios are always one group to the browser
 * - `value`: currently-selected radio value (Stage 2 — group-managed selection)
 * - `onChange`: dispatched by child Radios when clicked (Stage 2)
 *
 * Group sets `value`/`onChange` only when actively managing selection
 * (i.e., the user passed `value`, `defaultValue`, or `onChange` to `<Radios>`).
 * Otherwise the group is in "name-only" mode and child Radios manage their
 * own checked state, which the shared name keeps to one at a time.
 *
 * A group given only `onChange` manages the selection but holds no value
 * until its first change. Until then a Radio with a value shows its own
 * `defaultChecked`, still controlled, so that change doesn't flip it from
 * uncontrolled to controlled.
 */
export interface RadiosGroupContextValue {
  name?: string;
  /** `null` once a radio without a value was picked before the group held one, so no radio with a value shows checked. */
  value?: string | null;
  onChange?: (value: string) => void;
  /** Set with `onChange`. Tells the group a radio without a value, sharing its name, was picked. */
  pickWithoutValue?: () => void;
}

/**
 * Tells a surrounding `<Radios>` that one of its radios was picked. A radio
 * with a value hands the group that value. One without a value tells the
 * group nothing it reports, but when it shares the group's name the browser
 * has just unchecked the radio that showed checked, so the group learns the
 * pick left its radios and React doesn't check that one again, undoing the
 * pick. `Radio` and `RadioCard` call it with their effective name.
 */
export const pickInRadiosGroup = (
  group: RadiosGroupContextValue | undefined,
  value: string | number | readonly string[] | undefined,
  name: string | undefined
) => {
  if (!group?.onChange) return;
  if (value !== undefined) group.onChange(String(value));
  else if (name !== undefined && name === group.name) group.pickWithoutValue!();
};

/**
 * Shape of the Checkboxes group context. Like Radios but with array semantics
 * for multi-select.
 *
 * While the group manages the selection it also sets `registerChecked` and
 * `startingValue`. A group given only `onChange` holds no value until its
 * first change, so its choices register the values they start checked with,
 * and that change starts from them rather than from an empty array.
 */
export interface CheckboxesGroupContextValue {
  name?: string;
  value?: string[];
  onChange?: (values: string[]) => void;
  /** Registers a value a choice starts checked with, and returns the function that takes it back. */
  registerChecked?: (value: string) => () => void;
  /** The values registered as starting checked, each once, in the order they came. */
  startingValue?: () => string[];
}

/**
 * Registers a choice with its surrounding `<Checkboxes>` while it starts
 * checked, so a group with no value yet starts its first change from the
 * choices that were checked. `Checkbox` and `CheckboxCard` call it. It does
 * nothing outside a group that manages the selection, or without a value.
 */
export const useRegisterChecked = (
  group: CheckboxesGroupContextValue | undefined,
  value: string | undefined,
  startsChecked: boolean
) => {
  const register = group?.registerChecked;
  useClientLayoutEffect(() => {
    if (!register || value === undefined || !startsChecked) return;
    return register(value);
  }, [register, value, startsChecked]);
};

const RadiosContext = createContext<RadiosGroupContextValue | undefined>(
  undefined
);
const CheckboxesContext = createContext<
  CheckboxesGroupContextValue | undefined
>(undefined);

/**
 * Hook to read the full surrounding `<Radios>` group context (name + selection).
 * Returns `undefined` when not inside a `<Radios>` group.
 */
export const useRadiosGroup = () => useContext(RadiosContext);

/**
 * Hook to read the full surrounding `<Checkboxes>` group context.
 * Returns `undefined` when not inside a `<Checkboxes>` group.
 */
export const useCheckboxesGroup = () => useContext(CheckboxesContext);

/**
 * Hook to read just the shared `name` from a surrounding `<Radios>` group.
 * Child `<Radio>` components fall back to this when no local `name` prop is set.
 * Returns `undefined` outside of a `<Radios>` group.
 */
export const useRadiosName = () => useRadiosGroup()?.name;

/**
 * Hook to read just the shared `name` from a surrounding `<Checkboxes>` group.
 * Returns `undefined` outside of a `<Checkboxes>` group.
 */
export const useCheckboxesName = () => useCheckboxesGroup()?.name;

/** Provider for the Radios group context — used internally by Radios. */
export const RadiosProvider = RadiosContext.Provider;

/** Provider for the Checkboxes group context — used internally by Checkboxes. */
export const CheckboxesProvider = CheckboxesContext.Provider;

// --- Backward-compat aliases (Stage 1 names) -----------------------------
// Internal callers may still import these. Both still work because they refer
// to the same providers/hooks under the new shape.

/** @deprecated Use `RadiosProvider` (provides {name, value, onChange}). */
export const RadiosNameProvider = RadiosProvider;

/** @deprecated Use `CheckboxesProvider` (provides {name, value, onChange}). */
export const CheckboxesNameProvider = CheckboxesProvider;
