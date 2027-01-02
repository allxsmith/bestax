import { DescriptionList, classNames } from '@allxsmith/bestax-bulma';
import { NOW, date, md } from '../blocks/skelderby-world';
import type { Job } from '../data/plan';
import { useWidth } from './hooks';

/** The room a name and its date need, in pixels, before the next one's. */
const ROOM = 92;
const DOT = 8;

/**
 * Found, today, due and done on one line, in the order they fall. They're as
 * far apart as their days are, until two would write over each other. A phone
 * has them as a list.
 */
export function Timeline({ job }: { job: Job }) {
  const [widthRef, width] = useWidth<HTMLDivElement>();
  const isLate = job.late > 0;
  const today = date(NOW.toISOString().slice(0, 10));
  const points = [
    { name: 'Found', day: date(job.fix.found), isLate: false },
    { name: 'Today', day: today, isLate: false },
    { name: 'Due', day: job.dueOn, isLate: false },
    { name: 'Done', day: job.doneOn, isLate },
  ].sort((a, b) => a.day.getTime() - b.day.getTime());

  const first = points[0]!.day.getTime();
  const all = points.at(-1)!.day.getTime() - first || 1;
  const at = points.map(
    ({ day }) => ((day.getTime() - first) / all) * (width - 2 * DOT)
  );
  // Push each right of the one before it, then back in from the far end.
  for (let one = 1; one < at.length; one += 1)
    at[one] = Math.max(at[one]!, at[one - 1]! + ROOM);
  let end = width - 2 * DOT;
  for (let one = at.length - 1; one >= 0; one -= 1) {
    at[one] = Math.min(at[one]!, end);
    end = at[one]! - ROOM;
  }
  const placeOf = (name: string) =>
    at[points.findIndex(point => point.name === name)]! + DOT;

  return (
    <>
      <DescriptionList
        className="timeline-list"
        orientation="horizontal"
        aria-label="Its dates"
      >
        {points.map(point => (
          <DescriptionList.Item
            key={point.name}
            label={point.name}
            value={md(point.day)}
            className={classNames({ 'is-late': point.isLate })}
          />
        ))}
      </DescriptionList>
      <div className="timeline" ref={widthRef} aria-hidden="true">
        <span className="timeline-thread" />
        {isLate && width > 0 && (
          <span
            className="timeline-late"
            style={{
              insetInlineStart: placeOf('Due'),
              width: placeOf('Done') - placeOf('Due'),
            }}
          />
        )}
        {width > 0 &&
          points.map((point, place) => (
            <span
              key={point.name}
              className={classNames('timeline-point', {
                'is-late': point.isLate,
                'is-first': place === 0,
                'is-last': place === points.length - 1,
              })}
              style={{ insetInlineStart: at[place]! + DOT }}
            >
              <strong>{point.name}</strong>
              <span className="timeline-dot" />
              <span>{md(point.day)}</span>
            </span>
          ))}
      </div>
    </>
  );
}
