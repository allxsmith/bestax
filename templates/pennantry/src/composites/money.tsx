import { Icon, Paragraph, Span, Stat, Stats } from '@allxsmith/bestax-bulma';
import type { Total } from '../data/figures';
import { count, money } from '../data/write';

export const MADE = 'var(--pennantry-made)';
export const LOST = 'var(--pennantry-lost)';
export const SPENT = 'var(--pennantry-spent)';

/** Money made or lost: an arrow for which, and the sum. */
export function Net({ value }: { value: number }) {
  const isLoss = value < 0;
  return (
    <Span className="net">
      <Icon
        name={isLoss ? 'arrow-down' : 'arrow-up'}
        size="small"
        className={isLoss ? 'is-lost' : 'is-made'}
        ariaLabel={isLoss ? 'lost' : 'made'}
      />
      {money(Math.abs(value))}
    </Span>
  );
}

/** What the marks of a chart stand for. */
export function Keys({
  items,
}: {
  items: {
    name: string;
    color: string;
    shape?: 'block' | 'line' | 'dash' | 'dot';
  }[];
}) {
  return (
    <Paragraph className="keys" textSize="7" mb="2" aria-hidden="true">
      {items.map(({ name, color, shape = 'block' }) => (
        <Span key={name} className="key">
          {/* A color picked from data, which no class can hold. */}
          <span className={`key-mark is-${shape}`} style={{ color }} />
          {name}
        </Span>
      ))}
    </Paragraph>
  );
}

export const MADE_OR_LOST = [
  { name: 'Made money', color: MADE },
  { name: 'Lost money', color: LOST },
];

/** Spent, brought in, made or lost, and the bookings. */
export function Totals({ total }: { total: Total }) {
  return (
    <Stats className="totals" minCol={7}>
      <Stat label="Spent" value={money(total.spend)} />
      <Stat label="Brought in" value={money(total.brought)} />
      <Stat
        label={total.net < 0 ? 'Lost' : 'Made'}
        value={money(Math.abs(total.net))}
      />
      <Stat label="Bookings" value={count(total.booked)} />
    </Stats>
  );
}
