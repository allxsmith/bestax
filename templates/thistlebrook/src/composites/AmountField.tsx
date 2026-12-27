// An amount of money, typed with or without its cents.
import { Input } from '@allxsmith/bestax-bulma';

export function AmountField({
  id,
  label,
  value,
  onChange,
  hint,
  problem,
  placeholder = '0.00',
}: {
  id: string;
  label: string;
  value: string;
  onChange: (text: string) => void;
  hint?: string;
  problem?: string;
  placeholder?: string;
}) {
  return (
    <Input
      id={id}
      label={label}
      inputMode="decimal"
      autoComplete="off"
      iconLeftName="dollar-sign"
      placeholder={placeholder}
      value={value}
      onChange={event => onChange(event.target.value)}
      message={problem ?? hint}
      messageColor={problem ? 'danger' : undefined}
      aria-invalid={problem ? true : undefined}
    />
  );
}
