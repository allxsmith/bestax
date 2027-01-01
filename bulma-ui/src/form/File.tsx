import React, { forwardRef, useEffect, useState } from 'react';
import {
  classNames,
  usePrefixedClassNames,
  prefixedClassNames,
} from '../helpers/classNames';
import { useBulmaClasses, BulmaClassesProps } from '../helpers/useBulmaClasses';
import { useConfig } from '../helpers/Config';
import { useScopedNumberFormat } from '../helpers/localeFormat';
import {
  useInsideField,
  useInsideControl,
  rendersOwnField,
} from './FormContext';
import { Field } from './Field';
import { FormFieldProps } from './fieldProps';
import { useAutoLabelId } from './useAutoLabelId';
import { fieldInvalid, useFieldMessage } from './useFieldMessage';
import { bindable, type HolderProps } from './bindable';
import type { FieldBinding } from './fieldBinding';

/**
 * Props for the File component.
 * Inside an outer `Field`, or a `Control` with no `Field` around it, it
 * renders no `Field` of its own. The exception is `label`, `message`,
 * `horizontal` or `fieldClassName` in that bare `Control`: it keeps a `Field`
 * for them, nested in the `.control`, and warns in development. Wrap the
 * `Control` in a `Field` instead, and set the `label`, `horizontal` and class
 * name on that `Field`.
 *
 * @helperProps Helper props go on the `.file` wrapper `<div>`, with
 * `className`. The other attributes go on the `<input>`.
 * @extraProp {string} [accept] - File types the picker offers, as the native attribute takes them (`.pdf`, `image/*`, `application/pdf`). Browsers apply it in the picker only: a file dropped on the input lands whatever its type, so check `files` in `onChange` when the type matters.
 * @extraProp {(event: React.ChangeEvent<HTMLInputElement>) => void} [onChange] - Called when the user picks files, or drops them on the input. With the extras stylesheet loaded, a drop does what a pick does: it replaces what was picked and fires `input` and `change`. A drop of several files lands only with `multiple`.
 */
export interface FileProps
  extends
    Omit<
      React.InputHTMLAttributes<HTMLInputElement>,
      'size' | 'color' | 'type'
    >,
    Omit<BulmaClassesProps, 'color'>,
    FormFieldProps {
  /** Field label. Automatically associated with the file input via `htmlFor` — uses your `id` when provided, otherwise a generated one. The input then has two labels (this one plus the wrapping `file-label`); assistive tech reads both. Dropped inside an outer `Field`, whose own label associates instead when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`) and you set no `id` here. */
  label?: React.ReactNode;
  /** Props for the label element. An explicit `htmlFor` here overrides the automatic association (no id is generated then). */
  labelProps?: React.LabelHTMLAttributes<HTMLLabelElement> & {
    [key: string]: unknown;
  };
  /** Bulma color modifier for the file input. */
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
  /** Size modifier for the file input. */
  size?: 'small' | 'medium' | 'large' | undefined;
  /** Boxed file input. */
  isBoxed?: boolean;
  /** Whether the file input expands to full width. */
  isFullwidth?: boolean;
  /** Whether the file input expands to full width. @deprecated Use `isFullwidth` instead — `isFullwidth` wins if both are set. */
  isFullWidth?: boolean;
  /** Position the CTA on the right (with `hasName`). */
  isRight?: boolean;
  /** Center the file input within its container. */
  isCentered?: boolean;
  /**
   * Show a file name area. Without `fileName` it shows what the user picked: the file's name, or
   * a count when `multiple` lets them pick several (see `pickedFilesLabel`). Before a pick there is
   * no name area, and the root takes Bulma's `is-empty`. A reset of the input's form clears the
   * name, but clearing the input from code fires no change event and leaves it showing, so pass
   * `fileName` to control the text then.
   */
  hasName?: boolean;
  /** Text on the file CTA button (defaults to "Choose a file…"). */
  buttonLabel?: React.ReactNode;
  /**
   * Left icon element. It renders inside the `<label>` that names the file input, beside
   * `buttonLabel`, so leave an `Icon` here unnamed (`<Icon name="upload" />`): it is then
   * `aria-hidden`, while an `ariaLabel` would join the input's accessible name.
   */
  iconLeft?: React.ReactNode;
  /**
   * Right icon element. Sits inside the same `<label>` as `iconLeft`, so the same applies:
   * an `Icon` here with an `ariaLabel` joins the input's accessible name.
   */
  iconRight?: React.ReactNode;
  /** Additional CSS classes to apply. */
  className?: string | undefined;
  /** Additional CSS classes for the `<input>`. */
  inputClassName?: string;
  /**
   * Text for the file name area (with `hasName`), for a file chosen earlier or your own wording.
   * Setting it takes over from the picked file's name; an empty string shows no name area.
   */
  fileName?: string;
  /**
   * Builds the text `hasName` shows when several files are picked, from their count, for
   * localization. Default: `` `${count} files` ``, with the count written the way the `locale`
   * of a `LocaleProvider` around it writes numbers. A single pick shows its file's name.
   */
  pickedFilesLabel?: (count: number) => string;
  /**
   * Ties the input to one field of a form: `form.field(name)` from
   * `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write
   * your own. The form then holds the picked files, as an array with `multiple`
   * or without, a change and a blur reach it, and the field's error shows as
   * its `color` and `message`. It takes the place of `name`. A browser lets
   * nobody hand a file input its files, so the input shows what the user
   * picked, and is emptied when the form's value becomes anything else. To show
   * files the form starts with, bind a `Dropzone`.
   */
  bind?: FieldBinding<globalThis.File[] | null | undefined> | undefined;
}

const FileControl = forwardRef<HTMLInputElement, FileProps>(
  (
    {
      // Field props
      label,
      labelSize,
      labelProps,
      horizontal,
      message,
      messageColor,
      fieldClassName,
      color,
      size,
      isBoxed,
      isFullwidth,
      isFullWidth,
      isRight,
      isCentered,
      hasName,
      buttonLabel,
      iconLeft,
      iconRight,
      className,
      inputClassName,
      fileName,
      pickedFilesLabel,
      onChange,
      ...props
    },
    ref
  ) => {
    // What the user last picked, and the form a reset of which clears it.
    const [picked, setPicked] = useState<{
      count: number;
      firstName: string;
      form: HTMLFormElement | null;
    }>();
    const pickedForm = picked?.form;
    useEffect(() => {
      if (!pickedForm) return;
      let timer: ReturnType<typeof setTimeout> | undefined;
      // The reset event fires before the form resets, and a listener after this one can still
      // cancel it, so the name is cleared a task later, and only if the reset went ahead.
      const onReset = (event: Event) => {
        timer = setTimeout(() => {
          if (!event.defaultPrevented) setPicked(undefined);
        });
      };
      pickedForm.addEventListener('reset', onReset);
      return () => {
        pickedForm.removeEventListener('reset', onReset);
        clearTimeout(timer);
      };
    }, [pickedForm]);
    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      const { files, form } = event.target;
      setPicked(
        files?.length
          ? { count: files.length, firstName: files[0].name, form }
          : undefined
      );
      onChange?.(event);
    };
    const formatNumber = useScopedNumberFormat();
    const pickedText =
      picked &&
      (picked.count === 1
        ? picked.firstName
        : (pickedFilesLabel?.(picked.count) ??
          `${formatNumber ? formatNumber(picked.count) : picked.count} files`));
    const shownName = fileName ?? pickedText;

    const insideField = useInsideField();
    const insideControl = useInsideControl();
    const ownField = rendersOwnField('File', {
      insideField,
      insideControl,
      label,
      message,
      horizontal,
      fieldClassName,
    });
    const { controlId, fieldLabelProps } = useAutoLabelId({
      label,
      id: props.id,
      labelProps,
      rendersLabel: ownField,
    });
    const { classPrefix } = useConfig();
    // The input takes `controlId`, so `id` stays out of the spread, where an
    // undefined `id` key would wipe the id the label points at.
    const { id: _id, ...inputProps } = props;
    const { bulmaHelperClasses, rest } = useBulmaClasses({
      color,
      ...inputProps,
    });

    // Mutually exclusive alignment
    let alignmentClass: string | undefined;
    if (isRight && isCentered) {
      // If both are set, prefer isRight and warn in dev
      alignmentClass = prefixedClassNames(classPrefix, 'is-right');
    } else if (isRight) {
      alignmentClass = prefixedClassNames(classPrefix, 'is-right');
    } else if (isCentered) {
      alignmentClass = prefixedClassNames(classPrefix, 'is-centered');
    }

    const mainClass = usePrefixedClassNames('file', {
      [`is-${color}`]: !!color,
      [`is-${size}`]: !!size,
      'is-boxed': isBoxed,
      'is-fullwidth': isFullwidth ?? isFullWidth,
      'has-name': hasName,
      'is-empty': hasName && !shownName,
    });
    const fileClass = classNames(
      mainClass,
      bulmaHelperClasses,
      alignmentClass,
      className
    );

    const { messageEl, describedBy } = useFieldMessage(
      message,
      messageColor,
      rest['aria-describedby'] as string | undefined
    );

    const fileElement = (
      <div className={fileClass}>
        <label className={usePrefixedClassNames('file-label')}>
          <input
            ref={ref}
            className={classNames(
              usePrefixedClassNames('file-input'),
              inputClassName
            )}
            type="file"
            id={controlId}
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
          <span className={usePrefixedClassNames('file-cta')}>
            {iconLeft && (
              <span className={prefixedClassNames(classPrefix, 'file-icon')}>
                {iconLeft}
              </span>
            )}
            <span className={usePrefixedClassNames('file-label')}>
              {buttonLabel || 'Choose a file\u2026'}
            </span>
            {iconRight && (
              <span className={prefixedClassNames(classPrefix, 'file-icon')}>
                {iconRight}
              </span>
            )}
          </span>
          {hasName && shownName && (
            <span className={prefixedClassNames(classPrefix, 'file-name')}>
              {shownName}
            </span>
          )}
        </label>
      </div>
    );

    if (ownField) {
      return (
        <Field
          label={label}
          labelSize={labelSize}
          labelProps={fieldLabelProps}
          horizontal={horizontal}
          className={fieldClassName}
        >
          {fileElement}
          {messageEl}
        </Field>
      );
    }

    return (
      <>
        {fileElement}
        {messageEl}
      </>
    );
  }
);

/** The same files in the same order. */
const sameFiles = (
  a: readonly globalThis.File[],
  b: readonly globalThis.File[]
) => a.length === b.length && a.every((file, index) => file === b[index]);

/** The files a pick left in the input. */
const pickedFiles = (event: React.ChangeEvent<HTMLInputElement>) =>
  Array.from(event.target.files ?? []);

/**
 * Keeps a bound File to what it can show. A browser throws on a `value` for a
 * file input, so none is passed on. Once the field holds something other than
 * what was picked here, from a reset or a value set in code, a new key gives
 * the control a new, empty input.
 */
function FileHolder({
  control: Control,
  props: { value, onChange, ...props },
  controlRef,
}: HolderProps<Omit<FileProps, 'value'> & { value: globalThis.File[] }>) {
  const [picked, setPicked] = useState<{
    files: globalThis.File[];
    key: number;
  }>({ files: [], key: 0 });
  if (picked.files.length > 0 && !sameFiles(picked.files, value)) {
    setPicked({ files: [], key: picked.key + 1 });
  }
  return (
    <Control
      key={picked.key}
      {...props}
      ref={controlRef}
      onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
        setPicked({ ...picked, files: pickedFiles(event) });
        onChange?.(event);
      }}
    />
  );
}

/**
 * The `File` component provides a Bulma-styled file input, supporting color, size, boxed/fullwidth/align styles, icons, "has name", and filename display.
 *
 * @function
 * @param {FileProps} props - Props for the File component.
 * @returns {JSX.Element} The rendered file upload field.
 * @see {@link https://bulma.io/documentation/form/file/ | Bulma File documentation}
 */
export const File = bindable(FileControl, {
  empty: [],
  read: pickedFiles,
  Holder: FileHolder,
});

File.displayName = 'File';

export default File;
