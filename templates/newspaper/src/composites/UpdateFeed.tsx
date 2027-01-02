import { Link } from 'react-router';
import { Timeline, Title } from '@allxsmith/bestax-bulma';
import { clock, TODAY } from '../data/paper';
import { updateId, type Update } from '../data/live';
import { LiveTag } from './Story';

const SHOWN = 6;

/** The live story's newest lines, for the front page. */
export function UpdateFeed({
  updates,
  isNow,
}: {
  updates: Update[];
  isNow: boolean;
}) {
  const count = updates.length;
  return (
    <section className="soft-box" aria-labelledby="feed">
      <div className="box-head">
        <Title as="h2" className="hd is-24" id="feed" mb="0">
          {isNow ? 'Bridge day, live' : 'Bridge day, up to then'}
        </Title>
        {isNow && <LiveTag />}
      </div>
      <Timeline titleAs="h3" className="feed">
        {updates.slice(0, SHOWN).map(update => (
          <Timeline.Item
            key={update.time}
            time={clock(update.time)}
            dateTime={`${TODAY}T${update.time}`}
          >
            {update.short}
          </Timeline.Item>
        ))}
      </Timeline>
      <Link
        to={
          isNow || !updates[0]
            ? '/live/bridge-day'
            : `/live/bridge-day#${updateId(updates[0])}`
        }
        className="plain-link"
      >
        {isNow ? `Read all ${count} updates` : 'Read what came next'}
      </Link>
    </section>
  );
}
