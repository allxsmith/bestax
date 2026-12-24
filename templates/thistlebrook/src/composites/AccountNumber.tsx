// The account number of someone to pay. It takes the demo's made-up numbers
// only, so a real one never reaches the page.
import { useState } from 'react';
import { Input } from '@allxsmith/bestax-bulma';

const HINT = 'Eight digits. The demo takes only numbers that start 0000.';

/** The digits as a page shows them: `0000 0014`. */
const spaced = (digits: string) => digits.replace(/^(\d{4})(\d)/, '$1 $2');

export function AccountNumber({
  id,
  label,
  value,
  onChange,
  problem,
}: {
  id: string;
  label: string;
  /** The digits alone. */
  value: string;
  onChange: (digits: string) => void;
  /** What's wrong with it, once the form has checked. */
  problem?: string;
}) {
  const [refused, setRefused] = useState(false);
  const wrong = refused
    ? "That isn't a demo number. Start with 0000."
    : problem;
  return (
    <Input
      id={id}
      label={label}
      inputMode="numeric"
      autoComplete="off"
      required
      value={spaced(value)}
      onChange={event => {
        const digits = event.target.value.replace(/\D/g, '');
        // A digit that would start a real number is dropped as it's typed.
        const real = !'0000'.startsWith(digits.slice(0, 4));
        setRefused(real);
        if (!real) onChange(digits.slice(0, 8));
      }}
      message={wrong ?? HINT}
      messageColor={wrong ? 'danger' : undefined}
      aria-invalid={wrong ? true : undefined}
    />
  );
}

/** What's wrong with the digits typed, if anything is. */
export const numberProblem = (digits: string) =>
  digits.length === 8 ? undefined : 'Give all eight digits.';
