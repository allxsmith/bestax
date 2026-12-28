import React from 'react';

/**
 * Shared props for form components that render an optional Field wrapper.
 * When these props are provided and the component is not already inside a Field,
 * it will automatically render a Field around itself.
 */
// NOTE: the label/labelProps TSDoc here stays neutral about association
// mechanics — every inheritor auto-associates, but by different means:
// single-control inputs wire htmlFor/id (useAutoLabelId, #368/#493), group
// inputs wire aria-labelledby (useAutoLabelledBy, #494). Each component
// shadow-redeclares these members with its specific claim.
export interface FormFieldProps {
  /** Field label, rendered above the widget. */
  label?: React.ReactNode;
  /** Size for the label (used in horizontal layouts). */
  labelSize?: 'small' | 'normal' | 'medium' | 'large';
  /** Props for the label element. */
  labelProps?: React.LabelHTMLAttributes<HTMLLabelElement> & {
    [key: string]: unknown;
  };
  /** Horizontal field layout. */
  horizontal?: boolean;
  /**
   * Help or validation text under the widget. It describes the control its
   * label names through `aria-describedby`, so a screen reader reads it there.
   * With `color="danger"`, or `messageColor="danger"` on a control with no
   * `color` set, it's an error, so the control is also marked `aria-invalid`,
   * except where only a group could take it, such as `Checkboxes`. Pass
   * `aria-invalid={false}` for a red field that isn't invalid. An
   * `aria-invalid` you pass always wins.
   */
  message?: React.ReactNode;
  /** Bulma color for the message. */
  messageColor?: 'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';
  /** Additional CSS classes for the Field wrapper. */
  fieldClassName?: string;
}
