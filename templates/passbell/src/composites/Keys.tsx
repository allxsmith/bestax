// The menu as big keys. One that has a choice to make opens it first, and any
// other goes straight on the order.
import { useNavigate } from 'react-router';
import { Button, Title } from '@allxsmith/bestax-bulma';
import {
  asksFirst,
  GROUPS,
  itemOf,
  MENU,
  money,
  ring,
  type Line,
} from '../lunch';
import { say } from './Notice';

export function Keys({
  place,
  name,
  draft,
  left,
}: {
  place: string;
  name: string;
  draft: readonly Line[];
  left: Readonly<Record<string, number>>;
}) {
  const navigate = useNavigate();
  const press = (id: string) => {
    const item = itemOf(id);
    if (asksFirst(item)) {
      void navigate(`/till/${place}/add/${id}`);
      return;
    }
    ring(place, { item: id, count: 1, adds: [], without: [], note: '' });
    say(`${item.name} added to ${name}.`);
  };
  /** What's left once this order has its own. */
  const spare = (id: string) =>
    left[id] === undefined
      ? undefined
      : Math.max(
          0,
          left[id] -
            draft
              .filter(({ item }) => item === id)
              .reduce((sum, { count }) => sum + count, 0)
        );
  return (
    <div className="keys">
      {GROUPS.map(group => (
        <section key={group}>
          <Title as="h2">{group}</Title>
          <div className="keys-row">
            {MENU.filter(item => item.group === group).map(item => {
              const more = spare(item.id);
              return (
                <Button
                  key={item.id}
                  className="key"
                  disabled={more === 0}
                  onClick={() => press(item.id)}
                >
                  <strong>{item.name}</strong>
                  <span className="key-foot">
                    {more === 0
                      ? left[item.id]
                        ? 'No more left'
                        : 'Run out'
                      : money(item.cents)}
                    {more ? (
                      <span className="key-left">{more} left</span>
                    ) : null}
                  </span>
                </Button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
