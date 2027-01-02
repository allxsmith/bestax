import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { z } from 'zod';
import { Button, Input, Modal } from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { PageHead } from '../composites/PageHead';
import { useTitle } from '../composites/useTitle';
import {
  billOf,
  isTable,
  money,
  openToGo,
  stateOf,
  TABLE_PLACES,
  tablesText,
  tabAt,
  useLunch,
} from '../lunch';

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Ask what name to call out')
    .max(12, 'Keep it to 12 letters, so it fits on the dial'),
});

function ToGoForm() {
  const navigate = useNavigate();
  const form = useForm({ schema, defaultValues: { name: '' } });
  return (
    <Form
      form={form}
      onSubmit={({ name }) => void navigate(`/till/${openToGo(name)}`)}
    >
      <Input
        label="What name is it for?"
        autoComplete="off"
        bind={form.field('name')}
      />
      <FormSubmit color="primary" isFullwidth>
        Start the order
      </FormSubmit>
    </Form>
  );
}

export function Tables() {
  useTitle('Tables');
  const room = useLunch();
  const [isAsking, setIsAsking] = useState(false);
  const tables = TABLE_PLACES.map(place => {
    const tab = tabAt(room, place);
    return {
      tab,
      bill: billOf(tab, room.orders, room.taken),
      ...stateOf(tab, room),
    };
  });
  const toGo = room.tabs
    .filter(
      tab =>
        !isTable(tab.place) && !billOf(tab, room.orders, room.taken).isClosed
    )
    .map(tab => ({
      tab,
      bill: billOf(tab, room.orders, room.taken),
      ...stateOf(tab, room),
    }));
  /** Whoever has all their food is going to pay, and the rest may want more. */
  const linkTo = ({ tab, state }: (typeof tables)[number]) =>
    state === 'paying' || state === 'eating'
      ? `/pay/${tab.place}`
      : `/till/${tab.place}`;
  const { title, text } = tablesText(
    tables.map(({ state }) => state),
    room
  );
  return (
    <div className="page">
      <PageHead
        title={title}
        text={text}
        action={
          <Button color="primary" onClick={() => setIsAsking(true)}>
            New order to go
          </Button>
        }
      />
      <ul className="tables">
        {tables.map(each => (
          <li key={each.tab.place}>
            <Link to={linkTo(each)} className={`table-card is-${each.state}`}>
              <strong className="table-number">
                <span className="is-sr-only">Table </span>
                {each.tab.place.replace('table-', '')}
              </strong>
              <span>
                <strong>{each.text}</strong>
                {each.bill.lines.length > 0 && (
                  <span>{money(each.bill.owed)}</span>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {toGo.length > 0 && (
        <ul className="to-go" aria-label="To go">
          {toGo.map(each => (
            <li key={each.tab.id}>
              <Link to={linkTo(each)} className="to-go-card">
                <span>
                  <strong>{each.tab.name}</strong>
                  <span className="is-quiet">
                    {each.state === 'eating'
                      ? 'Ready to collect'
                      : each.state === 'free'
                        ? 'Nothing on it yet'
                        : each.text.replace(/^Food at/, 'Ready')}
                  </span>
                </span>
                <strong>{money(each.bill.owed)}</strong>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Modal
        className="room-dialog"
        active={isAsking}
        onClose={() => setIsAsking(false)}
        modalCardTitle="An order to go"
        type="card"
        portal
      >
        {isAsking && <ToGoForm />}
      </Modal>
    </div>
  );
}
