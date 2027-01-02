import { useNavigate, useParams } from 'react-router';
import { z } from 'zod';
import {
  Icon,
  Input,
  NumberInput,
  RadioCard,
  Radios,
  Select,
  toast,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { Picture } from '../composites/art';
import { Gone } from '../composites/Gone';
import { Card, Facts, Sky } from '../composites/Page';
import { useTitle } from '../hooks';
import type { Thing } from '../office';
import {
  arrives,
  byDaysLeft,
  daysLeft,
  isLow,
  isOverdue,
  leftWords,
  lineOf,
  leftOn,
  payDays,
  runningOut,
  sum,
  thingOf,
} from '../reading';
import { useWork } from '../work';
import {
  capital,
  count,
  dayThe,
  daysOn,
  longDay,
  manyWords,
  money,
} from '../write';
import { amount, soFar } from '../composites/amount';

const schema = z.object({
  many: z
    .number()
    .int('Type a whole number')
    .min(1, 'Type how many')
    .nullable()
    .refine(many => many !== null, 'Type how many'),
  extra: amount('Type an amount, or leave it empty'),
  payOn: z.string(),
});

function OrderForm({ thing }: { thing: Thing }) {
  const { office, send } = useWork();
  const navigate = useNavigate();
  const supplier = office.suppliers.find(({ id }) => id === thing.supplier);
  const days = supplier
    ? payDays(office, daysOn(office.now.date, supplier.terms))
    : [];
  const form = useForm({
    schema,
    defaultValues: {
      many: thing.batch,
      extra: '',
      payOn:
        days.reduce<(typeof days)[number] | undefined>(
          (most, each) => (!most || each.left > most.left ? each : most),
          undefined
        )?.day ?? '',
    },
  });
  const [ordered, typed, payOn] = form.watch(['many', 'extra', 'payOn']);
  const extra = soFar(typed);
  const goods = sum([(ordered ?? 0) * thing.cost]);
  const total = sum([goods, supplier?.shipping ?? 0, extra]);
  const unit = thing.unit ? ` ${thing.unit}` : '';
  const more = arrives(office, thing);
  // What's left the day it's paid isn't the whole of it: a later day can sink.
  const line = lineOf(
    office,
    payOn ? { extra: { amount: total, day: payOn } } : {}
  );
  const sinks = payOn
    ? line.find(({ day, left }) => day > payOn && left < 0)
    : undefined;
  return (
    <Form
      className="page order"
      form={form}
      onSubmit={async ({ many: number, extra: added, payOn: day }) => {
        const went = await send(
          to =>
            to.order({
              thing: thing.id,
              count: number,
              extra: added,
              ...(supplier ? { payOn: day } : {}),
            }),
          ''
        );
        if (!went) return;
        toast.success(
          supplier
            ? `Ordered: ${number}${unit} ${thing.many} from ${supplier.name}.`
            : `The workshop has been asked for ${number} ${thing.many}.`
        );
        void navigate(`/stock/${thing.id}`);
      }}
    >
      <Card title={supplier ? `To ${supplier.name}` : 'To the workshop'}>
        <div className="order-thing">
          <Picture id={thing.id} size={52} />
          <span>
            <strong>{thing.name}</strong>
            <span className="is-quiet">
              {money(thing.cost, 2)} {thing.unit ? `a ${thing.unit}` : 'each'}
            </span>
          </span>
          <NumberInput
            allowEmpty
            bind={form.field('many')}
            aria-label={`How many ${thing.many}${thing.unit ? `, in ${thing.unit}` : ''}`}
            min={thing.box}
            step={thing.box}
            labels={{
              increase: `${thing.box} more`,
              decrease: `${thing.box} fewer`,
            }}
          />
          <strong className="figure order-sum">{money(goods, 2)}</strong>
        </div>
        {supplier ? (
          <>
            <Input
              bind={form.field('extra')}
              className="order-extra"
              label="Tax, or anything else they add"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              iconLeftName="dollar-sign"
            />
            <Facts
              className="totals"
              facts={[
                [capital(thing.many), money(goods, 2)],
                ['Shipping', money(supplier.shipping, 2)],
                ...(extra
                  ? [['Added', money(extra, 2)] as [string, string]]
                  : []),
                ['Total', money(total, 2)],
              ]}
            />
            <p className="is-quiet">
              Tax isn’t worked out here. Add the line your supplier gives you.
            </p>
          </>
        ) : (
          <>
            <Facts
              facts={(thing.needs ?? []).map(({ id, each }) => {
                const part = thingOf(office, id)!;
                const needed = Math.ceil((ordered ?? 0) * each * 10) / 10;
                const words = `${needed.toLocaleString()}${part.unit ? ` ${part.unit}` : ''}`;
                return [
                  part.name,
                  needed > part.on ? (
                    <span key={id} className="is-bad">
                      {words}, and there are {part.on.toLocaleString()}
                    </span>
                  ) : (
                    `${words} of ${part.on.toLocaleString()}`
                  ),
                ];
              })}
            />
            <p className="is-quiet slab-foot">
              Nothing is paid for it: the wages and the materials are on the
              line already.
            </p>
          </>
        )}
      </Card>
      {supplier ? (
        <Card
          title="When to pay"
          note={`They ask for it within ${supplier.terms} days. This is what’s left in the bank that day.`}
        >
          <Radios bind={form.field('payOn')} aria-label="When to pay">
            {days.map(({ day }) => {
              const left = sum([leftOn(lineOf(office), day), -total]);
              return (
                <RadioCard
                  key={day}
                  value={day}
                  title={
                    <span className="pay-day">
                      {longDay(day)}
                      <span
                        className={`figure ${left < 0 ? 'is-bad' : 'is-quiet'}`}
                      >
                        {leftWords(left)}
                      </span>
                    </span>
                  }
                />
              );
            })}
          </Radios>
          {sinks ? (
            <p className="pay-note">
              <Icon name="triangle-exclamation" size="small" /> The line still
              touches the ground later, on {dayThe(sinks.day)}.
            </p>
          ) : null}
          <FormSubmit
            color="primary"
            size="medium"
            isFullwidth
            isLoading={form.formState.isSubmitting}
          >
            <Icon name="truck" />
            <span>Send the order</span>
          </FormSubmit>
          <p className="is-quiet is-small under-button">
            It goes on the line as soon as you send it.
          </p>
        </Card>
      ) : (
        <Card title="When it’s here">
          <p className="card-words">
            {longDay(more)}, if they start today. There’s enough on the shelf
            for {manyWords(daysLeft(thing), 'working day')}.
          </p>
          <FormSubmit
            color="primary"
            size="medium"
            isFullwidth
            isLoading={form.formState.isSubmitting}
          >
            Ask the workshop
          </FormSubmit>
        </Card>
      )}
    </Form>
  );
}

export function Order() {
  const { office } = useWork();
  const navigate = useNavigate();
  const { id } = useParams();
  const first =
    runningOut(office).find(({ coming }) => !coming) ?? byDaysLeft(office)[0]!;
  const thing = id ? thingOf(office, id) : first;
  useTitle(thing ? `Order ${thing.many}` : 'Nothing here');
  if (!thing)
    return (
      <Gone
        title="There’s nothing like that to order"
        words="It may have another name."
        back={{ to: '/stock', name: 'See all stock' }}
      />
    );
  const left = daysLeft(thing);
  const supplier = office.suppliers.find(each => each.id === thing.supplier);
  const gap = thing.lead - left;
  const unit = thing.unit ? ` ${thing.unit}` : '';
  return (
    <>
      <Sky
        back={{ to: '/stock', name: 'All stock' }}
        title={`${supplier ? 'Order' : 'Make more'} ${thing.many}`}
        lead={`${thing.on.toLocaleString()}${unit} left, which is ${manyWords(left, 'working day')}. ${
          supplier?.name ?? 'The workshop'
        } takes ${count(thing.lead)}${
          thing.coming
            ? `, and ${thing.coming.count}${unit} more ${isOverdue(office, thing) ? 'was due on' : 'is already on its way for'} ${dayThe(thing.coming.day)}`
            : isLow(office, thing)
              ? `, so there’ll be a gap of about ${manyWords(gap, 'day')}`
              : ''
        }.`}
        actions={
          <Select
            label="Something else"
            value={thing.id}
            onChange={event =>
              void navigate(`/order/${event.target.value}`, { replace: true })
            }
          >
            {[...office.stock]
              .sort((a, b) => a.name.localeCompare(b.name))
              .map(each => (
                <option key={each.id} value={each.id}>
                  {each.name}
                </option>
              ))}
          </Select>
        }
      />
      <OrderForm key={thing.id} thing={thing} />
    </>
  );
}
