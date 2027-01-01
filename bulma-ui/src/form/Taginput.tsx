import React, {
  forwardRef,
  useState,
  useRef,
  useEffect,
  useCallback,
  useId,
} from 'react';
import { classNames, prefixedClassNames } from '../helpers/classNames';
import { useMergedRef } from '../helpers/mergeRefs';
import { useConfig, useIconLibrary } from '../helpers/Config';
import { DeleteTarget } from '../helpers/deleteTarget';
import { useBulmaClasses, BulmaClassesProps } from '../helpers/useBulmaClasses';
import { useFocusWithin } from '../helpers/useFocusWithin';
import { useFormReset } from '../helpers/useFormReset';
import { getActiveElementInTree, isEventInside } from '../helpers/shadowDom';
import { hoverHandlers } from '../helpers/hoverHandlers';
import {
  useLocaleMatcher,
  useScopedNumberFormat,
} from '../helpers/localeFormat';
import {
  useInsideField,
  useInsideControl,
  rendersOwnField,
  useFieldsetDisabled,
} from './FormContext';
import { Field } from './Field';
import { FormFieldProps } from './fieldProps';
import { useAutoLabelId } from './useAutoLabelId';
import {
  fieldInvalid,
  splitControlState,
  useFieldMessage,
} from './useFieldMessage';
import { Icon } from '../elements/Icon';
import { bindable } from './bindable';
import type { FieldBinding } from './fieldBinding';

/**
 * Represents a tag item object with a value and optional label.
 */
export interface TaginputItem {
  /** The tag value. */
  value: string;
  /** Display label (optional). */
  label?: string;
  [key: string]: unknown;
}

/** A tag can be either a TaginputItem object or a plain string. */
export type TaginputTag = TaginputItem | string;

/** The accessible names Taginput gives its parts, in your app's language. */
export interface TaginputLabels {
  /**
   * Names the input when no label names it. An empty string counts as none.
   * @defaultValue 'Add tag'
   */
  input?: string;
  /**
   * Names the suggestion list when no label with an id names the input. An
   * empty string counts as none.
   * @defaultValue 'Suggestions'
   */
  suggestions?: string;
}

type IconLibrary = 'fa' | 'mdi' | 'ion' | 'material-icons' | 'material-symbols';

// An IME that's composing owns every key: Enter confirms what it composed,
// the arrows move through its candidates, and Escape cancels it. Safari can
// say so with `keyCode` 229 rather than `isComposing` (#1102).
const isComposing = (e: React.KeyboardEvent): boolean =>
  e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229;

// A press on a suggestion would take focus from the input, since a
// suggestion can't hold it, and hand it to whatever focusable element is
// around the Taginput, such as a Modal's, whose focus closes the list before
// the click lands. Cancelling the press keeps focus in the input, as
// Autocomplete's list does, and the click still adds the tag.
const keepFocus = (e: React.MouseEvent) => e.preventDefault();

// Whether two values hold the same, through plain objects and arrays, since
// a tag written inline is new objects all the way down on each render.
// Two Dates are the same at the same time. Anything else, a class instance
// say, is the same only as itself.
// `seen` holds the pairs under comparison, so a tag that loops back on
// itself ends.
const sameValue = (
  a: unknown,
  b: unknown,
  seen: [object, object][] = []
): boolean => {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  if (a instanceof Date && b instanceof Date) {
    return Object.is(a.getTime(), b.getTime());
  }
  const plain = (value: object) =>
    Array.isArray(value) ||
    [Object.prototype, null].includes(Object.getPrototypeOf(value));
  if (!plain(a) || !plain(b) || Array.isArray(a) !== Array.isArray(b)) {
    return false;
  }
  if (seen.some(([x, y]) => x === a && y === b)) return true;
  seen.push([a, b]);
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every(
      key =>
        key in b &&
        sameValue(
          (a as Record<string, unknown>)[key],
          (b as Record<string, unknown>)[key],
          seen
        )
    )
  );
};
const sameTags = (a: TaginputTag[], b: TaginputTag[]): boolean =>
  sameValue(a, b);

/**
 * Props for the Taginput component. The other attributes go on the wrapper
 * `<div>`, except `aria-invalid` and `aria-errormessage`, which report the
 * input's state and go on the input.
 * Inside an outer `Field`, or a `Control` with no `Field` around it, it
 * renders no `Field` of its own. The exception is `label`, `message`,
 * `horizontal` or `fieldClassName` in that bare `Control`: it keeps a `Field`
 * for them, nested in the `.control`, and warns in development. Wrap the
 * `Control` in a `Field` instead, and set the `label`, `horizontal` and class
 * name on that `Field`.
 * @extraProp {string} [className] - Additional CSS classes.
 * @extraProp {React.Ref<HTMLInputElement>} [ref] - Ref forwarded to the input element.
 * @extraProp {React.FocusEventHandler<HTMLDivElement>} [onFocus] - Called once, as focus comes into the control from outside it, and not as it moves between its parts: the field and its tags.
 * @extraProp {React.FocusEventHandler<HTMLDivElement>} [onBlur] - Called once, as focus leaves the control as a whole, and not as it moves between its parts: the field and its tags.
 */
export interface TaginputProps
  extends
    Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>,
    Omit<BulmaClassesProps, 'color'>,
    FormFieldProps {
  /** Field label. Automatically associated with the text input via `htmlFor` — uses your `id` when provided, otherwise a generated one. Dropped inside an outer `Field`, whose own label associates instead when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`) and you set no `id` here; it then replaces the `aria-label="Add tag"` fallback (or `labels.input`) too. With `data`, the label naming the input also names the open suggestion list, through `aria-labelledby`, when it has an id: this label always does, and an outer `Field`'s does unless you wired it by hand without an `id` in its `labelProps`. Otherwise the list is named "Suggestions", or `labels.suggestions`. */
  label?: React.ReactNode;
  /** Props for the label element. An explicit `htmlFor` here overrides the automatic association (no id is generated then). With `data`, while the label names the input, the suggestion list's `aria-labelledby` points at it, through an `id` here when you give one and a generated one otherwise. */
  labelProps?: React.LabelHTMLAttributes<HTMLLabelElement> & {
    [key: string]: unknown;
  };
  /** Applied to the inner text input (the labellable control), not the wrapper div. */
  id?: React.HTMLAttributes<HTMLElement>['id'];
  /** The current tags (controlled). */
  value?: TaginputTag[] | undefined;
  /**
   * Default tags (uncontrolled). A reset of the control's form puts the value
   * back to this, and calls `onChange` with it when that changes the value. A
   * `value` you hold is left as it is, and `onChange` isn't called.
   */
  defaultValue?: TaginputTag[] | undefined;
  /**
   * Autocomplete suggestions. With `data` set, even to an empty array, the
   * text input is a `role="combobox"` that controls the suggestion list and
   * points `aria-activedescendant` at the highlighted suggestion. Without it
   * there's no list, so the input stays a plain text field. The list shows
   * the suggestions that contain what's typed, ignoring case, and inside a
   * `LocaleProvider` with a `locale`, ignoring accents too where that
   * language does, so "cafe" finds "Café".
   */
  data?: string[] | undefined;
  /** Placeholder text when no tags. */
  placeholder?: string | undefined;
  /** Object property to use as display field. */
  field?: string;
  /** Allow creating new tags not in suggestions. */
  allowNew?: boolean;
  /** Allow duplicate tags. */
  allowDuplicates?: boolean;
  /** Open autocomplete dropdown on focus. */
  openOnFocus?: boolean;
  /** Remove tag on backspace. Default: true. */
  removeOnKeys?: boolean;
  /** Keys to confirm tag creation. Default: ['Enter', ',']. */
  confirmKeys?: string[];
  /** Show close button on tags. Default: true. */
  closable?: boolean;
  /** Attach tags visually. */
  attached?: boolean;
  /**
   * Maximum number of tags allowed. At the limit the text input stays but
   * turns read-only, so focus stays put and the label still names it. It
   * takes no more tags and the suggestion list stays closed. Backspace (with
   * `removeOnKeys`) or a tag's remove button makes room again. While the
   * counter shows, it describes the input.
   */
  maxTags?: number;
  /** Maximum length of input. */
  maxlength?: number;
  /** Whether the input is disabled. */
  disabled?: boolean | undefined;
  /** Whether the input is read-only. */
  readonly?: boolean;
  /** Applies rounded corners to the tags. */
  rounded?: boolean;
  /** Truncates long tag text with ellipsis. */
  ellipsis?: boolean;
  /**
   * Shows a counter of the number of tags, written the way the `locale` of
   * a `LocaleProvider` around it writes numbers.
   */
  hasCounter?: boolean;
  /**
   * Characters that split pasted text into tags. Each part goes through the
   * same checks as a typed tag, against the tags before it, the paste's own
   * included, and adding stops at `maxTags`. `onChange` fires once for the
   * whole paste, and `onAdd` once for each tag it adds.
   */
  onPasteSeparators?: string[];
  /** Validation function called before adding a tag. */
  beforeAdding?: (tag: string) => boolean;
  /** Custom function for creating tag objects from input. */
  createTag?: (input: string) => TaginputTag;
  /** Keeps the first autocomplete suggestion highlighted. */
  keepFirst?: boolean;
  /** Keeps the autocomplete dropdown open after selection. */
  keepOpen?: boolean;
  /**
   * Shows a loading spinner in the input.
   * Under `prefers-reduced-motion: reduce` the spinner stops and stays
   * drawn (with bestax's CSS loaded).
   */
  loading?: boolean;
  /**
   * Names each tag's remove button in place of "Remove" and the tag's text,
   * the same name for every button, as for a translation. Each button is
   * then described by its tag's text, so it still says which tag it
   * removes, except with a `tagTemplate`, whose content is left as it
   * renders.
   */
  ariaCloseLabel?: string;
  /** The accessible names it gives its parts, in your app's language. A `LocaleProvider` doesn't change them. */
  labels?: TaginputLabels;
  /** Icon name for the input field. */
  icon?: string;
  /** Icon library to use. */
  iconLibrary?: IconLibrary;
  /** Icon style variant (e.g., 'solid', 'outlined'). */
  iconVariant?: string;
  /** Additional icon modifiers. */
  iconFeatures?: string | string[];
  /** Input color variant. */
  color?:
    'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger' | undefined;
  /** Tag color variant. */
  tagColor?:
    | 'primary'
    | 'link'
    | 'info'
    | 'success'
    | 'warning'
    | 'danger'
    | 'dark'
    | 'light';
  /** Size variant. */
  size?: 'small' | 'medium' | 'large' | undefined;
  /**
   * Form field name. When set, one hidden input per tag is rendered. They're
   * disabled with the Taginput, so a disabled Taginput posts nothing.
   */
  name?: string | undefined;
  /** Optional id of the form the hidden inputs belong to. */
  form?: string | undefined;
  /** Callback when tags change. */
  onChange?: ((tags: TaginputTag[]) => void) | undefined;
  /** Callback when tag is added. */
  onAdd?: (tag: TaginputTag) => void;
  /**
   * Callback when tag is removed. When it's the last tag and its remove
   * button had focus, focus has already moved to the remove button before
   * it, or to the input, as it fires.
   */
  onRemove?: (tag: TaginputTag, index: number) => void;
  /** Callback when typing in input. */
  onTyping?: (value: string) => void;
  /** Custom render for tags. */
  tagTemplate?: (tag: TaginputTag) => React.ReactNode;
  /**
   * Ties the tags to one field of a form: `form.field(name)` from
   * `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write
   * your own. The form then holds the tags, as an array, a change and a blur
   * reach it, and the field's error shows as its `color` and `message`. It
   * takes the place of `name`, `value` and `defaultValue`.
   */
  bind?: FieldBinding<TaginputTag[] | null | undefined> | undefined;
}

const TaginputControl = forwardRef<HTMLInputElement, TaginputProps>(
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
      value: controlledValue,
      defaultValue = [],
      data: dataProp,
      placeholder,
      field = 'label',
      allowNew = true,
      allowDuplicates = false,
      openOnFocus = false,
      removeOnKeys = true,
      confirmKeys = ['Enter', ','],
      closable = true,
      attached = false,
      maxTags,
      maxlength,
      disabled: disabledProp,
      readonly = false,
      rounded = false,
      ellipsis = false,
      hasCounter = true,
      onPasteSeparators = [','],
      beforeAdding,
      createTag,
      keepFirst = false,
      keepOpen = true,
      loading = false,
      ariaCloseLabel,
      labels,
      icon,
      iconLibrary: iconLibraryProp,
      iconVariant,
      iconFeatures,
      color,
      tagColor,
      size,
      onChange,
      onAdd,
      onRemove,
      onTyping,
      tagTemplate,
      name,
      form,
      id,
      className,
      ...props
    },
    ref
  ) => {
    const disabled = useFieldsetDisabled(disabledProp);
    const insideField = useInsideField();
    const insideControl = useInsideControl();
    const ownField = rendersOwnField('Taginput', {
      insideField,
      insideControl,
      label,
      message,
      horizontal,
      fieldClassName,
    });
    // The input takes `aria-invalid` and `aria-errormessage`, which report
    // its state, and the wrapper the rest (#2002).
    const { control: controlState, rest: wrapperProps } =
      splitControlState(props);
    const { bulmaHelperClasses, rest } = useBulmaClasses(wrapperProps);
    const { classPrefix } = useConfig();
    const defaultIconLibrary = useIconLibrary();
    const formatNumber = useScopedNumberFormat();
    const matchText = useLocaleMatcher();
    const resolvedLibrary = iconLibraryProp || defaultIconLibrary || 'fa';
    const pcn = (
      ...args: (
        | string
        | number
        | undefined
        | null
        | false
        | Record<string, unknown>
        | unknown[]
      )[]
    ) => prefixedClassNames(classPrefix, ...args);
    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const focusWithin = useFocusWithin(rest.onFocus, rest.onBlur, {
      target: inputRef,
    });
    const dropdownRef = useRef<HTMLDivElement>(null);

    const [internalTags, setInternalTags] =
      useState<TaginputTag[]>(defaultValue);
    const [inputValue, setInputValue] = useState('');
    const [isActive, setIsActive] = useState(false);
    const [highlightedIndex, setHighlightedIndex] = useState(-1);
    const baseId = useId();
    const listboxId = `${baseId}-listbox`;
    const counterId = `${baseId}-counter`;

    // With `data` the input offers suggestions, so it's a combobox, even
    // while none match. Without it there's never a list, so it stays a plain
    // text field.
    const hasSuggestions = dataProp !== undefined;
    const data = dataProp ?? [];

    // Use controlled or internal tags
    const tags = controlledValue !== undefined ? controlledValue : internalTags;

    const isMaxReached = maxTags !== undefined && tags.length >= maxTags;
    // The suggestion list points `aria-labelledby` at the label that names
    // the input, so with suggestions it needs that label's id.
    const {
      controlId,
      fieldLabelProps,
      labelled,
      labelId: listLabelId,
    } = useAutoLabelId({
      label,
      id,
      labelProps,
      rendersLabel: ownField,
      needsLabelId: hasSuggestions,
    });

    // Get display value from tag
    const getDisplayValue = (tag: TaginputTag): string => {
      if (typeof tag === 'string') return tag;
      const fieldValue = tag[field];
      if (typeof fieldValue === 'string') return fieldValue;
      return tag.value || '';
    };

    // Filter autocomplete data
    // The suggestions the list shows while it's open (`active`) or not.
    const suggestionsWhen = (active: boolean) =>
      data.filter(item => {
        const displayValue = item.toLowerCase();
        const matchesInput = matchText
          ? matchText(item, inputValue)
          : displayValue.includes(inputValue.toLowerCase());
        const notAlreadyAdded =
          allowDuplicates ||
          !tags.some(
            tag => getDisplayValue(tag).toLowerCase() === displayValue
          );
        const hasInput = inputValue || (openOnFocus && active);
        return matchesInput && notAlreadyAdded && hasInput;
      });
    const filteredData = suggestionsWhen(isActive);
    // What an arrow key that opens the list lands in.
    const openingSuggestions =
      isActive || !openOnFocus ? filteredData : suggestionsWhen(true);
    // At the tag limit the list stays closed, since it could only offer tags
    // past the limit (#1087).
    const listOpen = isActive && !isMaxReached && filteredData.length > 0;

    // keepFirst: auto-highlight first item when dropdown opens
    useEffect(() => {
      if (keepFirst && isActive && filteredData.length > 0) {
        setHighlightedIndex(0);
      }
    }, [keepFirst, isActive, filteredData.length]);

    // Update tags
    const updateTags = useCallback(
      (newTags: TaginputTag[]) => {
        if (controlledValue === undefined) {
          setInternalTags(newTags);
        }
        onChange?.(newTags);
      },
      [controlledValue, onChange]
    );

    // A reset of the form puts the tags back to `defaultValue` and drops what
    // was typed toward the next one. Held tags stay as their owner has them.
    // Tags are compared by what they hold, since a `defaultValue` written
    // inline is new objects on each render, and value by value, since a tag
    // can carry what JSON can't write.
    useFormReset(
      containerRef,
      () => {
        setInputValue('');
        if (controlledValue !== undefined) return;
        setInternalTags(defaultValue);
        if (!sameTags(defaultValue, tags)) {
          onChange?.(defaultValue);
        }
      },
      { form }
    );

    // Add tags from text typed, pasted or picked from the list. Each one is
    // checked against the tags before it, this batch's included, so a paste
    // of several adds them all in one change (#1101). Only `createTag` turns
    // text into an object.
    const addTags = useCallback(
      (values: string[]) => {
        if (disabled || readonly) return;

        let next = tags;
        const added: TaginputTag[] = [];
        for (const value of values) {
          // A paste can bring more tags than there's room for, and at the
          // limit the read-only input still takes Enter.
          if (maxTags !== undefined && next.length >= maxTags) break;

          const displayValue = value.trim();
          if (!displayValue) continue;
          const lower = displayValue.toLowerCase();

          // Duplicates, data and the dropdown filter all compare
          // case-insensitively.
          if (
            !allowDuplicates &&
            next.some(tag => getDisplayValue(tag).toLowerCase() === lower)
          )
            continue;

          // Without allowNew, only a suggestion can become a tag.
          if (!allowNew && !data.some(d => d.toLowerCase() === lower)) continue;

          if (beforeAdding && !beforeAdding(displayValue)) continue;

          const tag = createTag ? createTag(displayValue) : displayValue;
          next = [...next, tag];
          added.push(tag);
        }
        if (added.length === 0) return;

        updateTags(next);
        added.forEach(tag => onAdd?.(tag));
        setInputValue('');
        if (!keepOpen) {
          setIsActive(false);
        }
        setHighlightedIndex(-1);
      },
      [
        disabled,
        readonly,
        tags,
        maxTags,
        allowDuplicates,
        allowNew,
        data,
        field,
        updateTags,
        onAdd,
        beforeAdding,
        createTag,
        keepOpen,
      ]
    );

    // Remove tag
    const removeTag = useCallback(
      (index: number) => {
        /* istanbul ignore next: both triggers (delete button click, Backspace handler) are already gated on disabled/readonly */
        if (disabled || readonly) return;

        const removedTag = tags[index];
        const newTags = tags.filter((_, i) => i !== index);
        updateTags(newTags);
        onRemove?.(removedTag, index);
      },
      [disabled, readonly, tags, updateTags, onRemove]
    );

    // Handle input change
    const handleInputChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        const newValue = e.target.value;

        // Check if a confirm key was typed
        const lastChar = newValue.slice(-1);
        if (confirmKeys.includes(lastChar) && lastChar !== 'Enter') {
          const valueWithoutKey = newValue.slice(0, -1).trim();
          if (valueWithoutKey) {
            addTags([valueWithoutKey]);
          }
          return;
        }

        setInputValue(newValue);
        onTyping?.(newValue);

        if (newValue && data.length > 0) {
          setIsActive(true);
        }
      },
      [confirmKeys, addTags, onTyping, data.length]
    );

    // Handle paste
    const handlePaste = useCallback(
      (e: React.ClipboardEvent<HTMLInputElement>) => {
        if (onPasteSeparators.length === 0) return;

        const pastedText = e.clipboardData.getData('text');
        // Check if any separator exists in the pasted text
        const hasSeparator = onPasteSeparators.some(sep =>
          pastedText.includes(sep)
        );

        if (!hasSeparator) return;

        e.preventDefault();

        // Build a character class from all separators. A `-` is escaped
        // too, since between two others it would make a range.
        const escapedSeparators = onPasteSeparators.map(s =>
          s.replace(/[-.*+?^${}()|[\]\\]/g, '\\$&')
        );
        const regex = new RegExp(`[${escapedSeparators.join('')}]`);

        addTags(pastedText.split(regex));
      },
      [onPasteSeparators, addTags]
    );

    // Handle focus
    const handleFocus = useCallback(() => {
      if (openOnFocus && data.length > 0 && !disabled) {
        setIsActive(true);
      }
    }, [openOnFocus, data.length, disabled]);

    // Focus moving from the input to another element closes the list, so it
    // doesn't stay open over the field Tab moved to, or over anything else
    // that took focus (#2004), unless it moved into the list itself. Focus
    // going to no element, as when the window loses it, leaves the list to
    // the press-outside check, and Tab closes it itself, in case it leaves
    // for a frame.
    const handleBlur = useCallback((e: React.FocusEvent<HTMLInputElement>) => {
      const next = e.relatedTarget as Node | null;
      if (!next || dropdownRef.current?.contains(next)) return;
      setIsActive(false);
      setHighlightedIndex(-1);
    }, []);

    // Reaching the limit dismisses the list the way a click outside does, so
    // making room later doesn't bring it back unasked. It's an effect, not a
    // step in addTag, because a click on a suggestion also bubbles to the
    // container, whose focus on the input reopens the list in that same
    // event, and because a controlled value can reach the limit too.
    useEffect(() => {
      if (isMaxReached) {
        setIsActive(false);
        setHighlightedIndex(-1);
      }
    }, [isMaxReached]);

    // Handle click outside
    useEffect(() => {
      if (!isActive) return undefined;

      const handleClickOutside = (e: MouseEvent) => {
        if (containerRef.current && !isEventInside(e, containerRef.current)) {
          setIsActive(false);
          setHighlightedIndex(-1);
        }
      };

      document.addEventListener('mousedown', handleClickOutside);
      return () =>
        document.removeEventListener('mousedown', handleClickOutside);
    }, [isActive]);

    // Handle keyboard
    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent) => {
        if (disabled || readonly || isComposing(e)) return;

        // Handle confirm keys
        if (confirmKeys.includes(e.key)) {
          e.preventDefault();
          if (highlightedIndex >= 0 && filteredData[highlightedIndex]) {
            addTags([filteredData[highlightedIndex]]);
          } else if (inputValue.trim()) {
            addTags([inputValue]);
          }
          return;
        }

        switch (e.key) {
          case 'ArrowDown':
            e.preventDefault();
            // At the tag limit the list stays closed (#1087).
            if (isMaxReached) break;
            if (!isActive && data.length > 0) {
              // A closed list opens on its first suggestion, as
              // Autocomplete's does (#2006). Alt+Down Arrow opens it with
              // no highlight.
              setIsActive(true);
              setHighlightedIndex(
                e.altKey || openingSuggestions.length === 0 ? -1 : 0
              );
            } else if (!e.altKey) {
              setHighlightedIndex(prev =>
                prev < filteredData.length - 1 ? prev + 1 : prev
              );
            }
            break;
          case 'ArrowUp':
            e.preventDefault();
            if (isMaxReached) break;
            if (e.altKey) {
              // Alt+Up Arrow closes the list, as the combobox pattern has it.
              setIsActive(false);
              setHighlightedIndex(-1);
            } else if (!isActive && data.length > 0) {
              // And Up Arrow opens it on its last.
              setIsActive(true);
              setHighlightedIndex(openingSuggestions.length - 1);
            } else {
              setHighlightedIndex(prev => (prev > 0 ? prev - 1 : prev));
            }
            break;
          case 'Backspace':
            if (removeOnKeys && !inputValue && tags.length > 0) {
              e.preventDefault();
              removeTag(tags.length - 1);
            }
            break;
          case 'Escape':
            // Closing the suggestions claims the key, so a Modal around the
            // field stays open. With none showing, the key goes on to it.
            if (listOpen) e.preventDefault();
            setIsActive(false);
            setHighlightedIndex(-1);
            break;
          case 'Tab':
            // Tab moves on without picking, and the list doesn't stay open
            // over where it lands.
            setIsActive(false);
            setHighlightedIndex(-1);
            break;
        }
      },
      [
        disabled,
        readonly,
        confirmKeys,
        highlightedIndex,
        filteredData,
        openingSuggestions,
        isMaxReached,
        addTags,
        inputValue,
        isActive,
        listOpen,
        data.length,
        removeOnKeys,
        tags.length,
        removeTag,
      ]
    );

    // A browser scrolls to what has focus, not to an active descendant, so
    // the highlighted suggestion is brought into view here, as Autocomplete's
    // is: an arrow key can open the list on its last suggestion.
    useEffect(() => {
      if (highlightedIndex < 0) return;
      const option =
        dropdownRef.current?.querySelectorAll('[role="option"]')[
          highlightedIndex
        ];
      option?.scrollIntoView?.({ block: 'nearest' });
    }, [highlightedIndex]);

    // Combined ref
    const combinedRef = useMergedRef(inputRef, ref);

    // Focus input when container is clicked
    const handleContainerClick = useCallback(() => {
      inputRef.current?.focus();
    }, []);

    // Generate classes
    const taginputClasses = pcn('taginput', {
      'is-active': isActive,
      [`is-${size}`]: !!size,
      [`is-${color}`]: !!color,
      'is-disabled': disabled,
      'is-rounded': rounded,
      'is-ellipsis': ellipsis,
    });

    const containerClasses = pcn('taginput-container', {
      'is-attached': attached,
      'has-icons-left': !!icon,
    });

    const inputClasses = pcn('input', {
      [`is-${size}`]: !!size,
    });

    const tagClasses = pcn('tag', {
      [`is-${tagColor}`]: !!tagColor,
      [`is-${size}`]: !!size,
    });

    const combinedClasses = classNames(
      taginputClasses,
      bulmaHelperClasses,
      className
    );

    // Counter text
    const showCounter =
      hasCounter && (maxTags !== undefined || maxlength !== undefined);
    const write = formatNumber ?? String;
    const counterText =
      maxTags !== undefined
        ? `${write(tags.length)} / ${write(maxTags)}`
        : maxlength !== undefined
          ? `${write(inputValue.length)} / ${write(maxlength)}`
          : '';

    const counterClasses = pcn('help', 'counter');
    const tagsClasses = pcn('tags');
    // Whether each tag has its remove button.
    const removable = closable && !disabled && !readonly;
    const dropdownMenuClasses = pcn('dropdown-menu', 'is-active');
    const dropdownContentClasses = pcn('dropdown-content');
    const iconRightClass = pcn('icon', 'is-right');
    const loaderClass = pcn('loader', 'is-loading');

    // The other attributes go on the wrapper, so the input takes only the
    // counter's and the message's ids.
    const { messageEl, describedBy } = useFieldMessage(
      message,
      messageColor,
      showCounter ? counterId : undefined
    );

    // The combobox controls its listbox and points at the highlighted option,
    // the way Autocomplete's does. The listbox takes its name from the label
    // that names the combobox, the one this renders or a surrounding Field's,
    // and keeps a fallback name when no label names it or the one that does
    // has no id to point at. While no suggestion matches there's no listbox,
    // so the combobox is collapsed and points at nothing. It skips a
    // highlighted suggestion that's blank once trimmed, since that one can't
    // become a tag, and the option it points at is the one marked selected.
    const optionId = (index: number) => `${listboxId}-${index}`;
    const activeOptionId =
      listOpen && filteredData[highlightedIndex]?.trim()
        ? optionId(highlightedIndex)
        : undefined;
    const comboboxProps: React.InputHTMLAttributes<HTMLInputElement> = {
      role: 'combobox',
      'aria-expanded': listOpen,
      'aria-controls': listOpen ? listboxId : undefined,
      'aria-activedescendant': activeOptionId,
      'aria-haspopup': 'listbox',
      'aria-autocomplete': 'list',
    };

    const taginputElement = (
      <div
        ref={containerRef}
        className={combinedClasses}
        onClick={handleContainerClick}
        {...rest}
        {...focusWithin}
      >
        <div className={containerClasses}>
          {icon && (
            <Icon
              name={icon}
              library={resolvedLibrary}
              variant={iconVariant}
              features={iconFeatures}
              containerClassName={pcn('icon', 'is-left')}
            />
          )}
          <div className={tagsClasses}>
            {tags.map((tag, index) => {
              const displayVal = getDisplayValue(tag);
              // With one name for every remove button, each is described
              // by its tag's text, as Combobox's tags are (#2007), so the
              // text takes an id then. A tagTemplate's content is left as it
              // renders, since a span around it would change its spacing.
              const tagTextId =
                ariaCloseLabel && removable && !tagTemplate
                  ? `${baseId}-tag-${index}`
                  : undefined;
              return (
                <span key={index} className={tagClasses}>
                  {tagTemplate ? (
                    tagTemplate(tag)
                  ) : ellipsis || tagTextId ? (
                    <span
                      id={tagTextId}
                      title={ellipsis ? displayVal : undefined}
                    >
                      {displayVal}
                    </span>
                  ) : (
                    displayVal
                  )}
                  {removable && (
                    <button
                      type="button"
                      className={pcn('delete', 'is-small')}
                      onClick={e => {
                        e.stopPropagation();
                        // The last tag's button goes with its tag, so when it
                        // has focus, focus moves first to the button before
                        // it, or to the input when no tag is left, rather
                        // than dropping to the page (#2005). Another tag's
                        // button stays, keyed by its place, and keeps focus.
                        // It moves before the owner hears of the removal, so
                        // focus the owner moves then stays where they put it.
                        const button = e.currentTarget;
                        if (
                          index === tags.length - 1 &&
                          getActiveElementInTree(button) === button
                        ) {
                          // Every tag ends in its remove button.
                          const before = button.parentElement
                            ?.previousElementSibling?.lastElementChild as
                            HTMLElement | null | undefined;
                          (before ?? inputRef.current)?.focus();
                        }
                        removeTag(index);
                      }}
                      aria-label={ariaCloseLabel || `Remove ${displayVal}`}
                      aria-describedby={tagTextId}
                    >
                      <DeleteTarget />
                    </button>
                  )}
                </span>
              );
            })}
            <input
              ref={combinedRef}
              type="text"
              className={inputClasses}
              id={controlId}
              value={inputValue}
              placeholder={tags.length === 0 ? placeholder : undefined}
              disabled={disabled}
              // Read-only at the tag limit rather than gone, so focus stays
              // put and a label keeps naming it, and Backspace still makes
              // room (#1103).
              readOnly={readonly || isMaxReached}
              maxLength={maxlength}
              onChange={handleInputChange}
              onFocus={handleFocus}
              onBlur={handleBlur}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              {...(hasSuggestions && comboboxProps)}
              // Fallback name, dropped only when a rendered label actually
              // targets this input, its own or a surrounding Field's
              // (aria-label would win otherwise). A label pointing elsewhere
              // keeps the fallback so the input is never nameless.
              aria-label={labelled ? undefined : labels?.input || 'Add tag'}
              // The counter, while it shows, describes the input, so at the
              // limit it says why the field takes no more, and then the
              // message does.
              aria-describedby={describedBy}
              {...controlState}
              aria-invalid={fieldInvalid(
                message,
                color,
                messageColor,
                controlState['aria-invalid']
              )}
            />
          </div>
          {loading && (
            <span className={iconRightClass}>
              <span className={loaderClass} />
            </span>
          )}
        </div>

        {listOpen && (
          <div className={dropdownMenuClasses} onMouseDown={keepFocus}>
            <div
              ref={dropdownRef}
              id={listboxId}
              className={dropdownContentClasses}
              role="listbox"
              aria-labelledby={listLabelId}
              aria-label={
                listLabelId ? undefined : labels?.suggestions || 'Suggestions'
              }
              // It scrolls, and a browser can make a scroller a Tab stop of
              // its own, which would take Tab from the input to the list.
              tabIndex={-1}
            >
              {filteredData.map((item, index) => (
                <a
                  key={index}
                  id={optionId(index)}
                  className={pcn('dropdown-item', {
                    'is-active': index === highlightedIndex,
                  })}
                  onClick={() => addTags([item])}
                  // A pointer coming onto the option highlights it, from a
                  // page around a shadow root too.
                  {...hoverHandlers<HTMLAnchorElement>(hovered => {
                    if (hovered) setHighlightedIndex(index);
                  })}
                  role="option"
                  aria-selected={optionId(index) === activeOptionId}
                >
                  {item}
                </a>
              ))}
            </div>
          </div>
        )}

        {showCounter && (
          <small id={counterId} className={counterClasses}>
            {counterText}
          </small>
        )}

        {name &&
          tags.map((tag, i) => (
            <input
              key={`tag-input-${i}`}
              type="hidden"
              name={name}
              value={getDisplayValue(tag)}
              form={form}
              disabled={disabled}
            />
          ))}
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
          {taginputElement}
          {messageEl}
        </Field>
      );
    }

    return (
      <>
        {taginputElement}
        {messageEl}
      </>
    );
  }
);

/**
 * The `Taginput` component provides a tag/chip input field for managing multiple tags.
 *
 * @function
 * @param {TaginputProps} props - Props for the Taginput component.
 * @param {React.Ref<HTMLInputElement>} ref - Forwarded ref to the input element.
 * @returns {JSX.Element} The rendered taginput component.
 *
 * @example
 * // Basic usage
 * <Taginput
 *   placeholder="Add a tag..."
 *   onChange={(tags) => console.log(tags)}
 * />
 *
 * @example
 * // With autocomplete
 * <Taginput
 *   data={['React', 'Vue', 'Angular', 'Svelte']}
 *   allowNew={false}
 *   placeholder="Select frameworks..."
 * />
 */
export const Taginput = bindable(TaginputControl, { empty: [] });

Taginput.displayName = 'Taginput';

/** @deprecated Use `Taginput` — same component. */
export const TagInput = Taginput;

/** @deprecated Use `TaginputProps`. */
export type TagInputProps = TaginputProps;

export default Taginput;
