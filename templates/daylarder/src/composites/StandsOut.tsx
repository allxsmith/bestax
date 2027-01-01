import {
  Button,
  EmptyState,
  Icon,
  Paragraph,
  Span,
} from '@allxsmith/bestax-bulma';
import { hourClock, shortDay } from '../data/building';
import type { Stretch } from '../data/figures';
import { tenths } from '../data/write';

/** The stretches of hours above usual, the furthest over first. Each opens its day. */
export function StandsOut({
  name,
  stretches,
  day,
  onPick,
}: {
  name: string;
  stretches: Stretch[];
  day: number;
  onPick: (day: number) => void;
}) {
  return (
    <>
      {stretches.length ? (
        <ul className="stands-out">
          {stretches.slice(0, 5).map(stretch => (
            <li key={`${stretch.day} ${stretch.from}`}>
              <Button
                color="ghost"
                aria-pressed={stretch.day === day}
                onClick={() => onPick(stretch.day)}
              >
                <Icon name="triangle-exclamation" className="above-usual" />
                <span>
                  <Span
                    className="is-strong"
                    display="block"
                    textWeight={stretch.day === day ? 'semibold' : 'normal'}
                  >
                    {shortDay(stretch.day)}, {hourClock(stretch.from)} to{' '}
                    {hourClock(stretch.to)}
                  </Span>
                  <Span className="is-quiet" display="block" textSize="7">
                    {tenths(stretch.over)} kWh above the usual range
                  </Span>
                </span>
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          titleAs="h3"
          size="small"
          icon={<Icon name="circle-check" size="large" />}
          title="Nothing in two weeks"
          description={`${name} kept to its usual range every hour.`}
        />
      )}
      <Paragraph className="is-quiet" textSize="7" mt="4">
        The usual range is what the same hour drew over the 28 days to
        yesterday, leaving out the two highest and the two lowest.
      </Paragraph>
    </>
  );
}
