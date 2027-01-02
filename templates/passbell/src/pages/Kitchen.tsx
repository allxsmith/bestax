// The kitchen's screen, to read from across the room: the dial, what's cooking
// with a big "done", and what goes on next.
import { useRef, useState } from 'react';
import { Button, Icon, IconButton, Title } from '@allxsmith/bestax-bulma';
import { beyondDial, Dial, DialKey } from '../composites/Dial';
import { say } from '../composites/Notice';
import { Sheet } from '../composites/Sheet';
import { useKeptFocus } from '../composites/useKeptFocus';
import { useTitle } from '../composites/useTitle';
import { useWide } from '../composites/useWide';
import {
  billOf,
  canUndo,
  clock,
  cooking,
  countName,
  doneText,
  isLate,
  itemOf,
  jobNote,
  kitchen,
  kitchenTitle,
  listed,
  nextUp,
  useLunch,
  type Job,
  type Order,
} from '../lunch';

const leftText = (job: Job, now: number) => {
  const left = job.to - now;
  return left > 0 ? `${left} min` : left === 0 ? 'Now' : `${-left} min over`;
};

export function Kitchen() {
  useTitle('Kitchen');
  const isWide = useWide(576);
  const { orders, now, tabs, taken } = useLunch();
  const on = cooking(orders);
  const next = nextUp(orders);
  const far = beyondDial(orders, now);
  const [last, setLast] = useState<{ no: number; item: string; at: number }>();
  // Only for a slip: a minute on, or with the bill paid, it's done for good.
  const undoing = orders.find(
    order =>
      order.no === last?.no &&
      now === last.at &&
      canUndo(order, last.item, orders) &&
      !tabs.some(
        tab => tab.id === order.tab && billOf(tab, orders, taken).isClosed
      )
  );
  const listRef = useRef<HTMLUListElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const atRef = useRef(0);
  const keys = on.map(({ order, job }) => `${order.no} ${job.item}`);
  // "Done" takes its own button away, and the one in its place has the focus.
  useKeptFocus(keys, () => {
    const buttons = listRef.current?.querySelectorAll('button');
    return (
      buttons?.[Math.min(atRef.current, buttons.length - 1)] ??
      headRef.current?.querySelector('h2')
    );
  });
  const done = (order: Order, item: string, at: number) => {
    atRef.current = at;
    kitchen.done(order.no, item);
    setLast({ no: order.no, item, at: now });
    say(doneText(order, item));
  };
  return (
    <div className="page is-kitchen">
      <Title as="h1">{kitchenTitle(orders, now)}</Title>
      <div className="kitchen-dial">
        <Dial orders={orders} now={now} look={isWide ? 'full' : 'small'} />
        {!isWide && <p>The ring nearest the middle is drinks.</p>}
        <DialKey />
        {far.length > 0 && (
          <p>
            Not on the dial yet:{' '}
            {listed(far.map(({ name, due }) => `${name} at ${clock(due)}`))}.
          </p>
        )}
        {/* A real kitchen's clock moves by itself. */}
        <Button
          size="small"
          className="pass-minute"
          onClick={() => kitchen.passMinute()}
        >
          <Icon name="clock" />
          <span>Let a minute go by</span>
        </Button>
      </div>
      <div className="kitchen-side">
        <Sheet className="cooking">
          <div className="sheet-head" ref={headRef}>
            <Title as="h2" tabIndex={-1}>
              Cooking now
            </Title>
          </div>
          {on.length ? (
            <ul ref={listRef}>
              {on.map(({ order, job }, at) => {
                const note = jobNote(order, job);
                return (
                  <li key={keys[at]}>
                    <div className="cooking-job">
                      <span className="cooking-name">
                        <strong>{countName(job)}</strong>
                        <span>
                          {order.name}
                          {note && `. ${note}`}
                        </span>
                      </span>
                      <span
                        className={
                          isLate(order, now)
                            ? 'cooking-left is-late'
                            : 'cooking-left'
                        }
                      >
                        {leftText(job, now)}
                      </span>
                    </div>
                    <IconButton
                      icon={<Icon name="check" />}
                      className="done"
                      aria-label={`${countName(job)} for ${order.name}: done`}
                      onClick={() => done(order, job.item, at)}
                    />
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="is-quiet">Nothing is on.</p>
          )}
          {last && undoing && (
            <p className="undo">
              <span>
                {itemOf(last.item).name} done for {undoing.name}.
              </span>
              <Button
                size="small"
                onClick={() => {
                  const isBack = kitchen.undo(last.no, last.item);
                  setLast(undefined);
                  if (isBack) say(`${itemOf(last.item).name} is back on.`);
                }}
              >
                Undo
              </Button>
            </p>
          )}
        </Sheet>
        {next && (
          <section className="next-up" aria-label="What goes on next">
            <p>{next.lead}</p>
            <p className="next-title">{next.title}</p>
            <p>{next.text}</p>
          </section>
        )}
      </div>
    </div>
  );
}
