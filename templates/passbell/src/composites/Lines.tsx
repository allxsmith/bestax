// The lines of an order or a bill, and what they come to.
import { Link } from 'react-router';
import { Icon, IconButton } from '@allxsmith/bestax-bulma';
import {
  discountOf,
  itemOf,
  lineCents,
  money,
  wayOf,
  type Bill,
  type Line,
} from '../lunch';

export function Lines({
  lines,
  place,
  onRemove,
}: {
  lines: readonly Line[];
  /** Where the order is, when its lines can still be changed. */
  place?: string;
  onRemove?: (line: Line) => void;
}) {
  return (
    <ul className="lines">
      {lines.map(line => {
        const { name } = itemOf(line.item);
        const way = wayOf(line, true);
        return (
          <li key={line.id}>
            <span className="line-count">{line.count}</span>
            <span className="line-name">
              {place ? (
                <Link to={`/till/${place}/change/${line.id}`}>{name}</Link>
              ) : (
                <strong>{name}</strong>
              )}
              {way && <span>{way}</span>}
            </span>
            <span className="line-cents">{money(lineCents(line))}</span>
            {onRemove && (
              <IconButton
                icon={<Icon name="xmark" />}
                aria-label={`Take off ${name}${way ? `, ${way}` : ''}`}
                onClick={() => onRemove(line)}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function Sums({ bill, discount }: { bill: Bill; discount: string }) {
  const { name, percent } = discountOf(discount);
  const rows = [
    ...(bill.off
      ? [
          ['Food and drinks', money(bill.sum)],
          [`${name}, ${percent}% off`, money(-bill.off)],
        ]
      : []),
    ...(bill.paid ? [['Paid', money(-bill.paid)]] : []),
  ];
  return (
    <dl className="sums">
      {rows.map(([each, amount]) => (
        <div key={each}>
          <dt>{each}</dt>
          <dd>{amount}</dd>
        </div>
      ))}
      <div className="is-total">
        <dt>{bill.paid ? 'Left to pay' : 'Total'}</dt>
        <dd>{money(bill.paid ? bill.owed : bill.total)}</dd>
      </div>
    </dl>
  );
}
