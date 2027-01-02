import { money } from '../plan';

/** Amounts in a list, each with a bar under it on the scale they all share. */
export function Meters({
  rows,
  most,
  color,
}: {
  rows: readonly { name: string; amount: number }[];
  most: number;
  color: string;
}) {
  return (
    <ul className="meters">
      {rows.map(({ name, amount }) => (
        <li key={name}>
          <span>{name}</span>
          <span>{money(amount)}</span>
          <span
            className="meter-bar"
            aria-hidden="true"
            style={{ width: `${(amount / most) * 100}%`, background: color }}
          />
        </li>
      ))}
    </ul>
  );
}
