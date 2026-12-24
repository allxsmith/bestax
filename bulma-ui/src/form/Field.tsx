import React, { useCallback, useId, useMemo, useRef, useState } from 'react';
import { classNames, usePrefixedClassNames } from '../helpers/classNames';
import {
  warnDeprecatedColorProp,
  warnTextHelperColorProp,
} from '../helpers/colorDeprecations';
import { withSubComponents } from '../helpers/withSubComponents';
import { elementType, isElementOf } from '../helpers/elementType';
import {
  useBulmaClasses,
  BulmaClassesProps,
  validColors,
} from '../helpers/useBulmaClasses';
import {
  FieldProvider,
  FieldLabelIdProvider,
  FieldLabelElementIdProvider,
  FieldLabelForProvider,
  FieldLabelForReportProvider,
  useFieldLabelFor,
} from './FormContext';
import { useClientLayoutEffect } from '../helpers/useClientLayoutEffect';
import { Control } from './Control';

/**
 * Props for the Field component.
 */
export interface FieldProps
  extends
    React.HTMLAttributes<HTMLDivElement>,
    Omit<BulmaClassesProps, 'color' | 'backgroundColor'> {
  /** Renders the field as horizontal (label and control side by side). */
  horizontal?: boolean;
  /** Group controls in a row (optionally centered, right, or multiline). */
  grouped?: boolean | 'centered' | 'right' | 'multiline';
  /** Group controls as addons (optionally centered or right-aligned). */
  hasAddons?: boolean | 'centered' | 'right';
  /** Constrains the field to its content's width (used inside horizontal field bodies). */
  narrow?: boolean;
  /** Field label, rendered above the widget. Automatically names the one control the Field holds: a composed `InputBase`, `SelectBase`, `TextAreaBase`, `DateInputBase`, `MultiDateInputBase`, `TimeInputBase` or `DateTimeInputBase` (an `inline` picker has no input, so it takes nothing), or a bestax input that renders a single input of its own (`Input`, `Select`, `TextArea`, `Numberinput`, `PinInput`, `Slider`, `DateInput`, `MultiDateInput`, `TimeInput`, `DateTimeInput`, `Autocomplete`, `Combobox`, `TreeSelect`, `Cascader`, `Taginput`, `File`), adopts a generated id that the label's `htmlFor` points at, and a group (`Radios`, `Checkboxes`, `Rate`, `DateRangeInput`, `TimeRangeInput`, `DateTimeRangeInput`, or a composed `DateRangeInputBase`, `TimeRangeInputBase` or `DateTimeRangeInputBase`, `inline` or not) points `aria-labelledby` at the label's own id unless you gave the group an `aria-label` or `aria-labelledby`. A range `Slider` takes the id on its low thumb and also starts each thumb's name with the label through `aria-labelledby`, unless its `ariaLabel` names that thumb or its own `aria-label` or `aria-labelledby` takes the label's place. An `Autocomplete`, a `Combobox` or a `Taginput` also names its open list after the label through `aria-labelledby`, a `TreeSelect` its panel and the tree in it, and a `Cascader` its panel and its first column. `Checkbox`, `Radio` and `Switch` are named by their own children, and the label names one only when you wire it as you would any control with an `id` of its own, `labelProps={{ htmlFor }}` plus that control's `id`. Only the single inputs take the `htmlFor`, so once the Field's content has mounted the label keeps it only while one of them holds the id, and drops it over anything else: a group, a `Checkbox`, `Radio` or `Switch`, an `inline` picker, an inner `Field`, an input with an `id` of its own, markup of your own, or nothing at all. A server render, and the first render while hydrating, still write the `htmlFor`, which keeps hydration matching, and an input that mounts later puts it back. The label names an input with an `id` of your own only through `labelProps={{ htmlFor }}` set to that `id`, a `for` it always keeps; `labelProps={{ htmlFor: undefined }}` opts out. Skipped for `grouped`/`hasAddons` fields (multiple controls), and a nested `Field` starts its own scope, so a horizontal Field whose body holds an inner `Field` names the control there only when you wire it. Two controls in one plain labeled Field would both adopt the id, so give each an `id` of its own. */
  label?: React.ReactNode;
  /** Size for the label. */
  labelSize?: 'small' | 'normal' | 'medium' | 'large';
  /** Props for the label element. An explicit `htmlFor` key — even set to `undefined` — takes over the association. While the association is on, the label renders with the `id` given here, or a generated one, and a group control, a range `Slider`'s thumbs and an `Autocomplete`'s, a `Combobox`'s or a `Taginput`'s list point `aria-labelledby` at it. A label you take over gets no generated id, and no group points at it on its own. With an `id` here, though, a range `Slider`, an `Autocomplete` or a `Taginput` whose `id` your `htmlFor` names, or a `Combobox` whose field's `id` it names, still points its thumbs or its list at it, in a `grouped` or `hasAddons` Field too. To point a group in an inner `Field` at this label by hand, pass that `id`. Nothing in the inner `Field` takes the generated `htmlFor`, so the label drops it after mounting, and adding `htmlFor: undefined` keeps it out of server-rendered markup too. */
  labelProps?: React.LabelHTMLAttributes<HTMLLabelElement> & {
    [key: string]: unknown;
  };
  /** Text color for the field. */
  textColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /**
   * Renders no class: Bulma ships no field color CSS for a modifier to
   * match, and the prop doesn't reach the text color helper either. Passing
   * it logs a console warning in development.
   * @deprecated The prop renders nothing and will be removed in the next
   * major version. Use `textColor` / `bgColor` instead.
   */
  color?:
    'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger' | undefined;
  /** Background color for the field. */
  bgColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /** Additional CSS classes. */
  className?: string | undefined;
  /** Field content. */
  children?: React.ReactNode;
}

/**
 * Props for the FieldLabel component.
 */
export interface FieldLabelProps
  extends
    React.HTMLAttributes<HTMLDivElement>,
    Omit<BulmaClassesProps, 'color' | 'backgroundColor'> {
  /** Size for the field label. */
  size?: 'small' | 'normal' | 'medium' | 'large' | undefined;
  /**
   * Text color for the label. It renders nothing while a `color` prop is
   * present, even an undefined one.
   */
  textColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /**
   * Renders the text color helper (`has-text-<color>`), not a modifier:
   * Bulma ships no field label color CSS. It takes the place of `textColor`,
   * which renders nothing while this prop is present, even as `undefined`.
   * Passing it logs a console warning in development.
   * @deprecated Use `textColor` instead. This prop will be removed in the
   * next major version.
   */
  color?:
    'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger' | undefined;
  /** Background color for the label. */
  bgColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /** Additional CSS classes. */
  className?: string | undefined;
  /** Field label content. */
  children?: React.ReactNode;
}

/**
 * Props for the FieldBody component.
 */
export interface FieldBodyProps
  extends
    React.HTMLAttributes<HTMLDivElement>,
    Omit<BulmaClassesProps, 'color' | 'backgroundColor'> {
  /**
   * Text color for the field body. It renders nothing while a `color` prop
   * is present, even an undefined one.
   */
  textColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /**
   * Renders the text color helper (`has-text-<color>`), not a modifier:
   * Bulma ships no field body color CSS. It takes the place of `textColor`,
   * which renders nothing while this prop is present, even as `undefined`.
   * Passing it logs a console warning in development.
   * @deprecated Use `textColor` instead. This prop will be removed in the
   * next major version.
   */
  color?:
    'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger' | undefined;
  /** Background color for the field body. */
  bgColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /** Additional CSS classes. */
  className?: string | undefined;
  /** Field body content. */
  children?: React.ReactNode;
}

/**
 * FieldLabel component for rendering a Bulma field label. It renders the
 * label column of a horizontal `Field` (a `div` with the `field-label` class),
 * not a `<label>`, so text placed straight in it names nothing. Put a `<label>`
 * with the `label` class inside it and point its `htmlFor` at the control's
 * `id`, or give the horizontal `Field` a `label` prop, which renders this
 * column and its `<label>` for you. A `<label>` you put here names the
 * control through its `htmlFor` alone: a range `Slider`'s thumbs and an
 * `Autocomplete`'s, a `Combobox`'s or a `Taginput`'s list point
 * `aria-labelledby` at a `Field`'s label only when its `label` prop renders it
 * and it names the control. Where it would not name the control on its own, as in an inner `Field`,
 * pass `labelProps={{ htmlFor, id }}` with a matching `id` on the control.
 *
 * @function
 * @param {FieldLabelProps} props - Props for the FieldLabel component.
 * @returns {JSX.Element} The rendered field label.
 *
 * @example
 * <FieldLabel size="normal">
 *   <label className="label" htmlFor="name">Name</label>
 * </FieldLabel>
 */
export const FieldLabel: React.FC<FieldLabelProps> = ({
  size,
  textColor,
  bgColor,
  className,
  children,
  ...props
}) => {
  warnTextHelperColorProp('Field.Label', props);
  const { bulmaHelperClasses, rest } = useBulmaClasses({
    color: textColor,
    backgroundColor: bgColor,
    ...props,
  });

  const mainClass = usePrefixedClassNames('field-label', {
    [`is-${size}`]: !!size,
  });
  const fieldLabelClass = classNames(mainClass, bulmaHelperClasses, className);
  return (
    <div className={fieldLabelClass} {...rest}>
      {children}
    </div>
  );
};

/**
 * FieldBody component for rendering Bulma field body.
 *
 * @function
 * @param {FieldBodyProps} props - Props for the FieldBody component.
 * @returns {JSX.Element} The rendered field body.
 *
 * @example
 * <FieldBody><input className="input" /></FieldBody>
 */
export const FieldBody: React.FC<FieldBodyProps> = ({
  textColor,
  bgColor,
  className,
  children,
  ...props
}) => {
  warnTextHelperColorProp('Field.Body', props);
  const { bulmaHelperClasses, rest } = useBulmaClasses({
    color: textColor,
    backgroundColor: bgColor,
    ...props,
  });

  const mainClass = usePrefixedClassNames('field-body');
  const fieldBodyClass = classNames(mainClass, bulmaHelperClasses, className);
  return (
    <div className={fieldBodyClass} {...rest}>
      {children}
    </div>
  );
};

/**
 * The `Field` component is a Bulma-styled form field container.
 *
 * @function
 * @param {FieldProps} props - Props for the Field component.
 * @returns {JSX.Element} The rendered field container.
 * @see {@link https://bulma.io/documentation/form/general/#field | Bulma Field documentation}
 *
 * @example
 * // Labelled field — the label auto-associates with the composed base
 * <Field label="Email">
 *   <Control>
 *     <InputBase type="email" />
 *   </Control>
 * </Field>
 *
 * @example
 * // Horizontal field
 * <Field horizontal label="Name">
 *   <Control>
 *     <InputBase />
 *   </Control>
 * </Field>
 */
const FieldComponent: React.FC<FieldProps> = ({
  horizontal,
  grouped,
  hasAddons,
  narrow,
  label,
  labelSize,
  labelProps,
  textColor,
  color,
  bgColor,
  className,
  children,
  ...props
}) => {
  warnDeprecatedColorProp(
    'Field',
    color,
    'Use the textColor / bgColor props instead.'
  );
  const { bulmaHelperClasses, rest } = useBulmaClasses({
    color: textColor,
    backgroundColor: bgColor,
    ...props,
  });

  const mainClass = usePrefixedClassNames('field', {
    'is-horizontal': horizontal,
    'has-addons': !!hasAddons,
    'has-addons-centered': hasAddons === 'centered',
    'has-addons-right': hasAddons === 'right',
    'is-narrow': narrow,
    'is-grouped':
      grouped === true ||
      grouped === 'centered' ||
      grouped === 'right' ||
      grouped === 'multiline',
    'is-grouped-centered': grouped === 'centered',
    'is-grouped-right': grouped === 'right',
    'is-grouped-multiline': grouped === 'multiline',
  });
  const fieldClass = classNames(mainClass, bulmaHelperClasses, className);

  // Default labelSize to 'normal' when horizontal for proper baseline alignment
  const effectiveLabelSize = labelSize ?? (horizontal ? 'normal' : undefined);

  const labelClass = usePrefixedClassNames('label');

  // Auto-associate the label with a single composed base control (#495): the
  // label points at a generated id shared via context, which a composed base
  // adopts when the user supplied no id of their own.
  // Presence semantics on htmlFor — even an explicit `htmlFor: undefined`
  // means the caller owns the association. Grouped/addons fields hold several
  // controls, so no single association is generated for them.
  const generatedId = useId();
  const userWiredLabel = !!labelProps && 'htmlFor' in labelProps;
  const targetId =
    label && !userWiredLabel && !grouped && !hasAddons
      ? generatedId
      : undefined;
  // A group control (Radios, Checkboxes, Rate, a range picker and its base,
  // and an inline date or time picker) cannot take that `for`, so it points
  // `aria-labelledby` at the label
  // itself (#939).
  // The label gets an id whenever the association is on, unless the caller
  // gave it one.
  const labelId =
    labelProps?.id ?? (targetId ? `${targetId}-label` : undefined);
  // What the rendered label's `for` points at, generated or the caller's, and
  // the id it renders with, so a control can tell when a label wired by hand
  // names it and point at that label. An unlabeled Field passes on its
  // parent's. Unlike `targetId`, a label wired by hand passes on its own in
  // `grouped`/`hasAddons` Fields too, on purpose: those only stop the Field
  // picking one control out of several, and the caller's `for` has picked
  // one, so a range Slider or Autocomplete it names points at that label in
  // a row as well. A group reads the label element id below instead, which
  // stays off for a label wired by hand, since no group takes its `for`.
  const inheritedLabelFor = useFieldLabelFor();
  const labelForTarget = userWiredLabel ? labelProps.htmlFor : targetId;
  const ownLabelFor = useMemo(
    () => ({ htmlFor: labelForTarget, id: labelId }),
    [labelForTarget, labelId]
  );
  const labelFor = label ? ownLabelFor : inheritedLabelFor;

  // Whether the label keeps its generated `for` (#1004). Content that takes
  // the Field's id says so from a layout effect, and this Field's own layout
  // effect runs after its content's in the same commit, so by then every
  // report has landed. Until it runs, on the server and in the first render
  // while hydrating, the label writes the `for` as it always has. From then
  // on it keeps the `for` only while some content holds the id, and content
  // that mounts or changes later reports when it does. Counted in a ref, and
  // state is set only once settled, so content that takes the id renders
  // the Field just once.
  const takersRef = useRef(0);
  const settledRef = useRef(false);
  const [forTaken, setForTaken] = useState(true);
  const settle = useCallback(() => {
    if (settledRef.current) setForTaken(takersRef.current > 0);
  }, []);
  const reportLabelFor = useCallback(() => {
    takersRef.current += 1;
    settle();
    return () => {
      takersRef.current -= 1;
      settle();
    };
  }, [settle]);
  useClientLayoutEffect(() => {
    settledRef.current = true;
    if (targetId) settle();
  }, [targetId, settle]);
  const renderedTargetId = forTaken ? targetId : undefined;

  let renderedLabel = null;
  if (label) {
    if (horizontal) {
      renderedLabel = (
        <FieldLabel size={effectiveLabelSize}>
          <label
            htmlFor={renderedTargetId}
            {...labelProps}
            id={labelId}
            className={classNames(labelClass, labelProps?.className)}
            style={labelProps?.style}
          >
            {label}
          </label>
        </FieldLabel>
      );
    } else {
      renderedLabel = (
        <label
          htmlFor={renderedTargetId}
          {...labelProps}
          id={labelId}
          className={classNames(labelClass, labelProps?.className)}
          style={{ display: 'block', ...(labelProps?.style || {}) }}
        >
          {label}
        </label>
      );
    }
  }

  // If horizontal, wrap children in FieldBody (unless the user already provided
  // a FieldBody — either as the single child, or as one element among siblings
  // like <Field.Label/> + <Field.Body/>).
  let content = children;
  if (horizontal) {
    const named = (c: React.ReactNode, displayName: string): boolean =>
      React.isValidElement(c) &&
      (elementType(c) as { displayName?: unknown } | null)?.displayName ===
        displayName;
    const isFieldBody = (c: React.ReactNode): boolean =>
      isElementOf(c, FieldBody) || named(c, 'FieldBody');
    const isFieldLabel = (c: React.ReactNode): boolean =>
      isElementOf(c, FieldLabel) || named(c, 'FieldLabel');
    const childArray = React.Children.toArray(children);
    const userProvidedStructure = childArray.some(
      c => isFieldBody(c) || isFieldLabel(c)
    );
    if (userProvidedStructure) {
      content = children;
    } else {
      content = <FieldBody>{children}</FieldBody>;
    }
  }

  return (
    <FieldProvider value={true}>
      <FieldLabelIdProvider value={targetId}>
        <FieldLabelElementIdProvider value={targetId ? labelId : undefined}>
          <FieldLabelForProvider value={labelFor}>
            <FieldLabelForReportProvider
              value={targetId ? reportLabelFor : undefined}
            >
              <div className={fieldClass} {...rest}>
                {renderedLabel}
                {content}
              </div>
            </FieldLabelForReportProvider>
          </FieldLabelForProvider>
        </FieldLabelElementIdProvider>
      </FieldLabelIdProvider>
    </FieldProvider>
  );
};

FieldLabel.displayName = 'FieldLabel';
FieldBody.displayName = 'FieldBody';

export const Field = withSubComponents(
  FieldComponent,
  {
    Label: FieldLabel,
    Body: FieldBody,
    Control,
  },
  'Field'
);

export default Field;
