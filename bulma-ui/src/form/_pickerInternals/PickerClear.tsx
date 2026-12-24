import { Delete } from '../../elements/Delete';
import { usePrefixedClassNames } from '../../helpers/classNames';
import { useControlLoading } from '../controlLoading';

export interface PickerClearProps {
  /** The host's `clearable`. */
  clearable: boolean;
  /** Whether there is anything to clear, one end of a range included. */
  hasValue: boolean;
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  /** The button's accessible name, from the host's `labels.clear`. */
  label: string;
  size?: 'small' | 'medium' | 'large' | undefined;
  onClear: () => void;
}

/**
 * The clear button in a picker's field, before its launcher. It shows while
 * there is a value the user may change, and gives way to the loading spinner
 * of a Control the picker sits in, as the launcher does.
 */
export function PickerClear({
  clearable,
  hasValue,
  disabled,
  readOnly,
  label,
  size,
  onClear,
}: PickerClearProps) {
  const controlLoading = useControlLoading();
  const clearClass = usePrefixedClassNames('picker-clear');
  if (!clearable || !hasValue || disabled || readOnly || controlLoading) {
    return null;
  }
  return (
    <span className={clearClass}>
      <Delete
        size={size}
        ariaLabel={label}
        // Focus stays where it is until the click, so a press doesn't commit
        // text that's about to be cleared.
        onMouseDown={event => event.preventDefault()}
        onClick={onClear}
      />
    </span>
  );
}
