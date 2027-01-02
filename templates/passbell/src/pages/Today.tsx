import { useState } from 'react';
import { Link } from 'react-router';
import type { LabelProps } from 'recharts';
import { z } from 'zod';
import {
  Button,
  Icon,
  Input,
  Modal,
  RadioCard,
  Radios,
} from '@allxsmith/bestax-bulma';
import { BarChart, LineChart } from '@allxsmith/bestax-charts';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { say } from '../composites/Notice';
import { PageHead } from '../composites/PageHead';
import { Sheet } from '../composites/Sheet';
import { useTitle } from '../composites/useTitle';
import {
  addGivenBack,
  centsOf,
  clock,
  dayTotal,
  FLOAT,
  FLOAT_AT,
  hoursOf,
  money,
  payments,
  soldOf,
  useLunch,
  waitsOf,
  waitsText,
  type How,
} from '../lunch';

const MOST_BACK = 20_000;
const schema = z.object({
  what: z
    .string()
    .trim()
    .min(1, 'Say what it’s for')
    .max(60, 'Keep it to 60 letters'),
  cents: z
    .string()
    .transform(centsOf)
    .refine(
      cents => cents > 0 && cents <= MOST_BACK,
      `Enter an amount up to ${money(MOST_BACK)}, like 11.50`
    ),
  how: z.enum(['cash', 'card']),
  why: z
    .string()
    .trim()
    .min(1, 'Say why, for whoever counts up tonight')
    .max(80, 'Keep it to 80 letters'),
});

function GiveBackForm({ onClose }: { onClose: () => void }) {
  const form = useForm({
    schema,
    defaultValues: { what: '', cents: '', how: 'cash' as How, why: '' },
  });
  return (
    <Form
      form={form}
      onSubmit={async ({ what, cents, how, why }) => {
        const status = await payments
          .giveBack({ id: `back-${Date.now()}`, cents, how })
          .catch(() => 'refused' as const);
        if (status !== 'given-back') {
          say('The card machine didn’t answer, so nothing is given back.');
          return;
        }
        addGivenBack({ what, cents, how, why });
        say(
          `${money(cents)} given back ${how === 'cash' ? 'in cash' : 'to the card'}.`
        );
        onClose();
      }}
    >
      <Input
        label="What for?"
        placeholder="One coffee, Table 4"
        autoComplete="off"
        bind={form.field('what')}
      />
      <Input
        label="How much?"
        inputMode="decimal"
        autoComplete="off"
        iconLeft={<Icon name="dollar-sign" />}
        bind={form.field('cents')}
      />
      <Radios
        className="choices"
        label="How?"
        bind={form.field('how')}
        as="fieldset"
      >
        <RadioCard value="cash" title="Cash" hasIndicator={false} />
        <RadioCard value="card" title="Their card" hasIndicator={false} />
      </Radios>
      <Input label="Why?" autoComplete="off" bind={form.field('why')} />
      <FormSubmit color="primary" isFullwidth>
        Give it back
      </FormSubmit>
    </Form>
  );
}

/** "$285" over a bar, where the cents would only crowd it. */
const dollars = (cents: number) => `$${Math.round(cents / 100)}`;
/** A figure written on a chart. */
const FIGURE = {
  fill: 'var(--bulma-text-strong)',
  fontSize: 16,
  fontWeight: 650,
};
const TICK = { fill: 'var(--bulma-text-weak)', fontSize: 15 };
const hourName = (hour: number, isNow: boolean) =>
  `${hour % 12 || 12}${hour === 8 ? ' AM' : ''}${isNow ? ', so far' : ''}`;

export function Today() {
  useTitle('Today');
  const { orders, taken, givenBack, now, count } = useLunch();
  const [isGiving, setIsGiving] = useState(false);
  const hours = hoursOf(taken, now).map(({ hour, cents }, at, all) => ({
    hour: hourName(hour, at === all.length - 1),
    cents,
  }));
  const waits = waitsOf(orders).map(({ quarter, minutes }) => ({
    at: clock(quarter),
    minutes,
  }));
  const top = Math.ceil(Math.max(20, ...waits.map(each => each.minutes)) / 5);
  const ticks = Array.from({ length: top + 1 }, (_, at) => at * 5);
  const sold = soldOf(orders);
  const total = money(dayTotal(taken));
  return (
    <div className="page">
      <PageHead title={`${total} so far today`} text={waitsText(orders)} />
      <div className="day">
        <Sheet title="Money in, by the hour">
          <BarChart
            label="Money in, by the hour"
            description={`${total} since 8 in the morning.`}
            data={hours}
            dataKey="hour"
            series={[{ name: 'cents', label: 'Money in', color: 'var(--bar)' }]}
            height={270}
            hasLegend={false}
            hasYAxis={false}
            grid="none"
            valueFormatter={money}
            barProps={{
              barSize: 24,
              radius: [4, 4, 0, 0],
              isAnimationActive: false,
              label: {
                position: 'top',
                formatter: cents => dollars(Number(cents)),
                ...FIGURE,
              },
            }}
            xAxisProps={{ interval: 0, tickMargin: 8, tick: TICK }}
            chartProps={{ margin: { top: 28, right: 12, bottom: 0, left: 12 } }}
          />
        </Sheet>
        <Sheet title="Minutes from till to table">
          <LineChart
            label="Minutes from till to table"
            description={waitsText(orders)}
            data={waits}
            dataKey="at"
            series={[
              { name: 'minutes', label: 'Minutes', color: 'var(--bar)' },
            ]}
            height={270}
            hasLegend={false}
            curveType="linear"
            strokeWidth={3}
            lineProps={{
              isAnimationActive: false,
              dot: {
                r: 5,
                fill: 'var(--bar)',
                stroke: 'var(--bulma-scheme-main)',
                strokeWidth: 2,
              },
              // Both ends, which are what the sentence is about.
              label: ({
                x,
                y,
                value,
                index,
              }: LabelProps & { index?: number }) =>
                index === 0 || index === waits.length - 1 ? (
                  <text
                    x={Number(x)}
                    y={Number(y) - 14}
                    textAnchor="middle"
                    {...FIGURE}
                  >
                    {value}
                  </text>
                ) : (
                  <></>
                ),
            }}
            gridProps={{ strokeDasharray: undefined }}
            xAxisProps={{
              interval: 'equidistantPreserveStart',
              tickMargin: 8,
              tick: TICK,
            }}
            yAxisProps={{ width: 36, domain: [0, top * 5], ticks, tick: TICK }}
            chartProps={{ margin: { top: 24, right: 24, bottom: 0, left: 0 } }}
          />
        </Sheet>
        <Sheet title="What sells">
          <ul className="sells">
            {sold.map(({ id, name, count: many }) => (
              <li key={id}>
                <span>{name}</span>
                <span className="sells-bar" aria-hidden="true">
                  <span
                    style={{ width: `${(many / sold[0]!.count) * 100}%` }}
                  />
                </span>
                <strong>{many}</strong>
              </li>
            ))}
          </ul>
        </Sheet>
        <div className="day-side">
          <Sheet title="Given back">
            <ul className="given">
              {givenBack.map(({ id, what, why, cents, at, how }) => (
                <li key={id}>
                  <span>
                    <strong>{what}</strong>
                    <span className="is-quiet">
                      {clock(at)}, {how === 'cash' ? 'in cash' : 'to a card'}. “
                      {why}”
                    </span>
                  </span>
                  <strong>{money(-cents)}</strong>
                </li>
              ))}
            </ul>
            <Button isFullwidth onClick={() => setIsGiving(true)}>
              <Icon name="rotate-left" />
              <span>Give money back</span>
            </Button>
          </Sheet>
          <Sheet title="The drawer">
            <p className="is-quiet">
              Opened at {clock(FLOAT_AT)} with {money(FLOAT)}.
              {count.savedAt !== undefined &&
                ` Counted at ${clock(count.savedAt)}.`}
            </p>
            <Button as={Link} to="/today/drawer" color="primary" isFullwidth>
              {count.savedAt === undefined ? 'Count it' : 'Count it again'}
            </Button>
          </Sheet>
        </div>
      </div>
      <Modal
        className="room-dialog"
        active={isGiving}
        onClose={() => setIsGiving(false)}
        modalCardTitle="Give money back"
        type="card"
        portal
      >
        {isGiving && <GiveBackForm onClose={() => setIsGiving(false)} />}
      </Modal>
    </div>
  );
}
