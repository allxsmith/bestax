import type { loads } from '../reading';
import { useWork } from '../work';
import { many } from '../write';
import { Face } from './art';
import { useBookColors } from './Book';

const UNIT = 22;

/** One person's own books, against the days they have. */
export function MiniShelf({
  load,
}: {
  load: ReturnType<typeof loads>[number];
}) {
  const { board } = useWork();
  const colors = useBookColors();
  const { person, things, days, room, over, isDone } = load;
  // A long shelf gets narrower days, so it stays inside its card.
  const unit = Math.min(UNIT, 264 / Math.max(days, room, 1));
  return (
    <div className="mini">
      <div className="mini-head">
        <Face person={person} size={36} />
        <div>
          <strong>{person.name}</strong>
          <span className="is-quiet is-small">{person.job}</span>
        </div>
        <span className={`mini-state${over ? ' is-late' : ''}`}>
          {over
            ? `${many(over, 'day')} over`
            : isDone
              ? 'All done'
              : days === room
                ? 'Just fits'
                : `${many(room - days, 'day')} free`}
        </span>
      </div>
      <div className="mini-shelf" aria-hidden="true">
        <div className="mini-books">
          {things.map(thing => (
            <span
              key={thing.n}
              title={thing.title}
              className="mini-book"
              style={{
                ...colors(thing),
                width: thing.days * unit - 2,
                height: 46 + ((thing.n * 7) % 3) * 6,
              }}
            />
          ))}
        </div>
        <span className="mini-end" style={{ left: room * unit - 3 }} />
        <span className="mini-plank" style={{ width: room * unit + 1 }} />
      </div>
      <p className="is-quiet is-small">
        {many(days, 'day')} of work, {room} to do it in
        <span className="is-sr-only">
          {things.length
            ? `: ${things.map(({ title }) => title).join(', ')}`
            : ''}
          {board.you === person.id ? '. This is you' : ''}
        </span>
      </p>
    </div>
  );
}
