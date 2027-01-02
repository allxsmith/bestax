import { useState, type CSSProperties, type ReactElement } from 'react';
import { Button, Popover, Select } from '@allxsmith/bestax-bulma';
import type { Bill, Day } from '../office';
import { leftOn, leftWords, lineOf } from '../reading';
import { useWork } from '../work';
import { capital, dayThe, daysOn, longDay, money, workdays } from '../write';

/** The days a bill can go out on. None to choose from, when it can't wait. */
export function useDaysFor() {
  const { office } = useWork();
  const line = lineOf(office);
  return ({ latest, movedFrom, day }: Bill): Day[] =>
    latest > (movedFrom ?? day)
      ? workdays(daysOn(office.now.date, 1), latest).filter(each =>
          line.some(({ day: on }) => on === each)
        )
      : [];
}

/** Pays a bill on another day, and says what that leaves. */
export function useMove() {
  const { office, send } = useWork();
  return (bill: Bill, day: Day) =>
    send(
      to => to.move(bill.id, day),
      `${bill.full} is paid on ${dayThe(day)}, with ${leftWords(
        leftOn(lineOf(office, { move: { bill: bill.id, day } }), day)
      )} that day.`
    );
}

/** The day a bill goes out, to be picked first and then moved to. */
function PayOn({
  bill,
  days,
  onMove,
}: {
  bill: Bill;
  days: Day[];
  onMove: (day: Day) => void;
}) {
  const [day, setDay] = useState(bill.day);
  // Its own day is one of them, even when nothing new could be paid that day.
  const all = days.includes(bill.day) ? days : [bill.day, ...days];
  return (
    <form
      className="pay-on"
      onSubmit={event => {
        event.preventDefault();
        if (day !== bill.day) onMove(day);
      }}
    >
      <Select
        label="Pay it on"
        value={day}
        onChange={event => setDay(event.target.value)}
      >
        {all.map(each => (
          <option key={each} value={each}>
            {longDay(each)}
          </option>
        ))}
      </Select>
      <Button
        type="submit"
        color="primary"
        aria-disabled={day === bill.day || undefined}
      >
        Move it
      </Button>
    </form>
  );
}

/** What a paper on the line says when it's opened, with a way to move it. */
export function BillPopover({
  bills,
  day,
  left,
  children,
  ...place
}: {
  bills: Bill[];
  day: Day;
  left: number;
  children: ReactElement;
  className?: string;
  style?: CSSProperties;
}) {
  const daysFor = useDaysFor();
  const move = useMove();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <Popover
      {...place}
      contentClassName="bill-popover"
      position="auto"
      trigger={children}
      open={isOpen}
      onOpenChange={setIsOpen}
      appendToBody
    >
      <Popover.Body>
        <p className="is-quiet is-small">
          {longDay(day)}, {leftWords(left)}
        </p>
        {bills.map(bill => {
          const days = daysFor(bill);
          return (
            <section key={bill.id}>
              <p className="bill-name">
                <strong>{bill.full}</strong>
                <strong className="figure">{money(bill.amount, 2)}</strong>
              </p>
              {bill.brings ? (
                <p className="is-quiet">
                  {capital(bill.brings.what)}{' '}
                  {bill.brings.what.endsWith('s') ? 'come' : 'comes'} on{' '}
                  {dayThe(bill.brings.day)}, whenever it’s paid.
                </p>
              ) : null}
              {days.length ? (
                <PayOn
                  bill={bill}
                  days={days}
                  onMove={async to => {
                    setIsOpen(false);
                    if (await move(bill, to))
                      requestAnimationFrame(() =>
                        document
                          .querySelector<HTMLElement>(
                            `[data-bill~="${bill.id}"]`
                          )
                          ?.focus()
                      );
                  }}
                />
              ) : (
                <p className="is-quiet">It can’t wait any longer than that.</p>
              )}
            </section>
          );
        })}
      </Popover.Body>
    </Popover>
  );
}
