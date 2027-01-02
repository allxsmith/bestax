import { useNavigate } from 'react-router';
import { useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Input, TextArea } from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { say } from '../composites/Notice';
import { PageHead } from '../composites/PageHead';
import { Sheet } from '../composites/Sheet';
import { useTitle } from '../composites/useTitle';
import {
  COINS,
  countOf,
  drawerOf,
  drawerTitle,
  money,
  saveCount,
  useLunch,
} from '../lunch';

const countIn = (text: string) =>
  /^\s*\d{1,4}\s*$/.test(text) ? Number(text) : NaN;
const schema = z.object({
  coins: z.object(
    Object.fromEntries(
      COINS.map(({ id }) => [
        id,
        z
          .string()
          .transform(countIn)
          .refine(count => count >= 0, 'A whole number, up to 9999'),
      ])
    )
  ),
  note: z.string().trim().max(200, 'Keep it to 200 letters'),
});

export function Drawer() {
  const navigate = useNavigate();
  const { taken, givenBack, count } = useLunch();
  const form = useForm({
    schema,
    defaultValues: {
      coins: Object.fromEntries(
        COINS.map(({ id }) => [id, String(count.coins[id] ?? 0)])
      ),
      note: count.note,
    },
  });
  const texts = useWatch({ control: form.control, name: 'coins' });
  const coins = Object.fromEntries(
    COINS.map(({ id }) => [id, countIn(texts[id] ?? '') || 0])
  );
  const till = { taken, givenBack };
  const { float, cashIn, cashBack, expect } = drawerOf(till);
  const title = drawerTitle(till, coins);
  useTitle(title);
  return (
    <div className="page">
      <PageHead
        back={{ to: '/today', name: 'Today' }}
        title={title}
        text="Count it, then write what happened if you know."
      />
      <Form
        form={form}
        className="drawer"
        onSubmit={({ coins: counted, note }) => {
          saveCount(counted, note);
          say(`The count is saved. ${drawerTitle(till, counted)}.`);
          void navigate('/today');
        }}
      >
        <Sheet title="Count">
          <ul className="coins">
            {COINS.map(({ id, name, cents }) => (
              <li key={id}>
                <Input
                  label={name}
                  inputMode="numeric"
                  autoComplete="off"
                  bind={form.field(`coins.${id}`)}
                />
                <span className="coin-cents">{money(cents * coins[id]!)}</span>
              </li>
            ))}
          </ul>
        </Sheet>
        <Sheet className="tally">
          <dl className="sums">
            {[
              ['Started with', money(float)],
              ['Cash in', money(cashIn)],
              ['Cash given back', money(-cashBack)],
            ].map(([name, amount]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{amount}</dd>
              </div>
            ))}
            <div className="is-strong">
              <dt>Should be</dt>
              <dd>{money(expect)}</dd>
            </div>
            <div className="is-strong is-last">
              <dt>You counted</dt>
              <dd>{money(countOf(coins))}</dd>
            </div>
          </dl>
          <TextArea
            aria-label="What happened"
            placeholder="What happened, if you know?"
            rows={2}
            bind={form.field('note')}
          />
          <FormSubmit color="primary" isFullwidth>
            Save the count
          </FormSubmit>
        </Sheet>
      </Form>
    </div>
  );
}
