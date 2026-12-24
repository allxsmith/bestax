import { Flex, Span } from '@allxsmith/bestax-bulma';
import { LEVELS, type Level } from '../content';

const WORDS: Record<Exclude<Level, 'ok'>, string> = {
  warn: 'degraded',
  bad: 'with an outage',
  maint: 'with planned work',
};

/**
 * A bar for each of the last `count` days, colored by the day's worst level.
 * To a screen reader it is one image that says how many days weren't
 * operational, since ninety bars say nothing one by one.
 */
export function UptimeBars({
  days,
  count,
}: {
  days: Partial<Record<number, Level>>;
  count: number;
}) {
  const shown = Array.from(
    { length: count },
    (_, index) => days[90 - count + index] ?? 'ok'
  );
  const trouble = (Object.keys(WORDS) as Array<keyof typeof WORDS>)
    .map(level => [shown.filter(day => day === level).length, WORDS[level]])
    .filter(([days]) => days)
    .map(([days, words]) => `${days} ${days === 1 ? 'day' : 'days'} ${words}`);
  return (
    <Flex
      className="driftwire-days"
      role="img"
      aria-label={`The last ${count} days: ${
        trouble.length ? trouble.join(', ') : 'operational every day'
      }`}
    >
      {shown.map((level, index) => (
        <Span key={index} bgColor={LEVELS[level].color} />
      ))}
    </Flex>
  );
}
