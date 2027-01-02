// The order on the till: what's rung up, what it comes to, when it'll be ready,
// and the way to the kitchen.
import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  Button,
  Icon,
  Modal,
  RadioCard,
  Radios,
  Select,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  cancelOrder,
  clock,
  DISCOUNTS,
  isTable,
  itemOf,
  MOST_PEOPLE,
  offerText,
  sendOrder,
  setDiscount,
  setPeople,
  takeOff,
  wayOf,
} from '../lunch';
import { Dial } from './Dial';
import { Lines, Sums } from './Lines';
import { say } from './Notice';
import { Sheet } from './Sheet';
import { useKeptFocus } from './useKeptFocus';
import type { TicketState } from './useTicket';

function Ready({ ticket }: { ticket: TicketState }) {
  const { offer, shown, orders, room, tab } = ticket;
  if (!shown) return null;
  const isBack = !offer && shown.due > shown.told;
  return (
    <div className="ready">
      <div className="ready-dial">
        <Dial
          orders={orders}
          now={room.now}
          picked={shown.no}
          look="bare"
          label={`Where ${tab.name} comes on the lunch dial`}
        />
      </div>
      <p>
        <strong>Ready about {clock(shown.due)}</strong>
        <span>
          {offer
            ? offerText(offer, room.now)
            : isBack
              ? `It was ${clock(shown.told)}. The kitchen is running behind.`
              : 'The kitchen has it.'}
        </span>
      </p>
    </div>
  );
}

/** Sends it, and says what came of that. */
function send(ticket: TicketState) {
  const { tab, room } = ticket;
  const order = sendOrder(tab.place);
  if (order) {
    say(`${tab.name} is in the kitchen. Ready about ${clock(order.due)}.`);
    return;
  }
  const short = tab.draft.find(
    ({ item, count }) => count > (room.left[item] ?? Infinity)
  );
  say(
    short
      ? `${itemOf(short.item).name}: ${room.left[short.item] || 'none'} left, so nothing is sent.`
      : 'Something has run out since, so nothing is sent.'
  );
}

export function Ticket({
  ticket,
  isBrief = false,
}: {
  ticket: TicketState;
  /** Beside the kitchen, where there's room to send it and no more. */
  isBrief?: boolean;
}) {
  const { tab, bill, sent, offer } = ticket;
  const [isPicking, setIsPicking] = useState(false);
  const navigate = useNavigate();
  const ref = useRef<HTMLDivElement>(null);
  // Taking off a line takes its button too, and so does sending them all.
  useKeptFocus(
    tab.draft.map(({ id }) => id),
    () => ref.current?.querySelector('h2')
  );
  const sentLines = sent.flatMap(({ lines }) => lines);
  const hasLines = bill.lines.length > 0;
  return (
    <Sheet className="ticket">
      <div ref={ref}>
        <div className="sheet-head">
          <Title as="h2" tabIndex={-1}>
            {tab.name}
          </Title>
          {isBrief ? null : (
            <Select
              aria-label="How many people"
              className="people"
              value={String(tab.people)}
              onChange={event =>
                setPeople(tab.place, Number(event.target.value))
              }
            >
              {Array.from({ length: MOST_PEOPLE }, (_, at) => (
                <option key={at} value={at + 1}>
                  {at === 0 ? '1 person' : `${at + 1} people`}
                </option>
              ))}
            </Select>
          )}
        </div>
        {sentLines.length > 0 && (
          <>
            {offer && <p className="lines-head">In the kitchen already</p>}
            <Lines lines={sentLines} />
          </>
        )}
        {tab.draft.length > 0 && (
          <>
            {sentLines.length > 0 && <p className="lines-head">Not sent yet</p>}
            <Lines
              lines={tab.draft}
              place={isBrief ? undefined : tab.place}
              onRemove={
                isBrief
                  ? undefined
                  : line => {
                      takeOff(tab.place, line.id);
                      const way = wayOf(line);
                      say(
                        `${itemOf(line.item).name}${way ? `, ${way.toLowerCase()},` : ''} taken off.`
                      );
                    }
              }
            />
          </>
        )}
        {hasLines ? (
          <Sums bill={bill} discount={tab.discount} />
        ) : (
          <>
            <p className="is-quiet ticket-empty">
              Nothing yet. Press what they want and it goes here.
            </p>
            {!isTable(tab.place) && !isBrief && (
              <Button
                isFullwidth
                onClick={() => {
                  cancelOrder(tab.place);
                  say(`${tab.name} is taken off.`);
                  void navigate('/tables');
                }}
              >
                Cancel this order
              </Button>
            )}
          </>
        )}
        <Ready ticket={ticket} />
        {hasLines && (
          <div className="ticket-foot">
            {/* It can't come off what's already paid. */}
            {!isBrief && !bill.paid && (
              <Button onClick={() => setIsPicking(true)}>
                <Icon name="percent" />
                <span>Discount</span>
              </Button>
            )}
            {offer ? (
              <Button color="primary" onClick={() => send(ticket)}>
                Send to the kitchen
              </Button>
            ) : (
              !isBrief && (
                <Button as={Link} to={`/pay/${tab.place}`} color="primary">
                  {bill.owed ? 'Pay' : 'See the bill'}
                </Button>
              )
            )}
          </div>
        )}
      </div>
      <Modal
        className="room-dialog"
        active={isPicking}
        onClose={() => setIsPicking(false)}
        modalCardTitle={`A discount for ${tab.name}`}
        type="card"
        portal
      >
        <Radios
          className="choices"
          aria-label="Discount"
          name="discount"
          value={tab.discount}
          onChange={id => setDiscount(tab.place, id)}
        >
          {DISCOUNTS.map(({ id, name, text }) => (
            <RadioCard
              key={id}
              value={id}
              title={name}
              description={text}
              hasIndicator={false}
            />
          ))}
        </Radios>
        <Button color="primary" isFullwidth onClick={() => setIsPicking(false)}>
          Done
        </Button>
      </Modal>
    </Sheet>
  );
}
