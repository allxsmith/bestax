import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useFieldArray } from 'react-hook-form';
import { z } from 'zod';
import {
  Button,
  Icon,
  IconButton,
  Input,
  Select,
  toast,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { amount, soFar } from '../composites/amount';
import { Gone } from '../composites/Gone';
import { Card, Sky } from '../composites/Page';
import { Paper } from '../composites/Paper';
import { useTitle } from '../hooks';
import type { Invoice } from '../office';
import { customerOf, thingOf, totalOf } from '../reading';
import { useWork } from '../work';
import { count, money } from '../write';

const schema = z.object({
  customer: z.string().min(1, 'Pick who it’s for'),
  terms: z.string(),
  lines: z
    .array(
      z.object({
        thing: z.string().min(1, 'Pick what it is'),
        count: z
          .string()
          .trim()
          .regex(/^[1-9]\d{0,5}$/, 'Type how many'),
        each: amount('Type a price, like 6.75').refine(
          each => each > 0,
          'Type a price, like 6.75'
        ),
      })
    )
    .min(1),
});

const TERMS = ['14', '30', '45'];

function Edit({ invoice }: { invoice?: Invoice }) {
  const { office, send } = useWork();
  const navigate = useNavigate();
  const sold = office.stock.filter(({ price }) => price);
  const blank = { thing: '', count: '', each: '' };
  const form = useForm({
    schema,
    defaultValues: {
      customer: invoice?.customer ?? '',
      terms: String(invoice?.terms ?? 30),
      lines: invoice?.lines.map(line => ({
        thing: line.thing,
        count: String(line.count),
        each: line.each.toFixed(2),
      })) ?? [blank],
    },
  });
  const rows = useFieldArray({ control: form.control, name: 'lines' });
  const values = form.watch();
  // Which of the two buttons sent the form.
  const isSendingRef = useRef(true);
  const listRef = useRef<HTMLUListElement>(null);
  const [added, setAdded] = useState(0);
  // A new line takes the focus, and so does the one left by a line taken out.
  useEffect(() => {
    if (!added) return;
    const picks = listRef.current!.querySelectorAll('select');
    picks[picks.length - 1]?.focus();
  }, [added]);

  const preview = {
    ...(invoice ? { n: invoice.n } : {}),
    customer: values.customer,
    sent: null,
    terms: Number(values.terms),
    lines: values.lines
      .filter(({ thing }) => thing)
      .map(({ thing, count: many, each }) => ({
        thing,
        count: Number(many) || 0,
        each: soFar(each),
      })),
  };
  return (
    <>
      <Sky
        back={
          invoice
            ? { to: `/invoices/${invoice.n}`, name: `Invoice ${invoice.n}` }
            : { to: '/invoices', name: 'All invoices' }
        }
        title={invoice ? `Finish invoice ${invoice.n}` : 'New invoice'}
        lead="The paper shows what they’ll get as you fill it in."
      />
      <Form
        form={form}
        className="page invoice"
        aria-label={invoice ? `Invoice ${invoice.n}` : 'New invoice'}
        onSubmit={async draft => {
          const isSent = isSendingRef.current;
          const next = {
            customer: draft.customer,
            terms: Number(draft.terms),
            lines: draft.lines.map(line => ({
              ...line,
              count: Number(line.count),
            })),
          };
          let n = invoice?.n ?? 0;
          const { name } = customerOf(office, next.customer);
          const went = await send(async to => {
            n = await to.write({ ...next, ...(invoice ? { n } : {}) }, isSent);
          }, '');
          if (!went) return;
          toast.success(
            isSent
              ? `Invoice ${n} for ${money(totalOf(next.lines))} went to ${name}.`
              : `Invoice ${n} is kept as a draft.`
          );
          void navigate(`/invoices/${n}`);
        }}
      >
        <Paper invoice={preview} title="What they’ll get" />
        <Card title="What goes on it">
          <div className="edit-pair">
            <Select bind={form.field('customer')} label="Who it’s for">
              <option value="">Pick a customer</option>
              {office.customers.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </Select>
            <Select bind={form.field('terms')} label="Days to pay">
              {TERMS.map(days => (
                <option key={days} value={days}>
                  {days} days
                </option>
              ))}
            </Select>
          </div>
          <ul className="edit-lines" ref={listRef}>
            {rows.fields.map((row, at) => {
              const nth = `line ${count(at + 1)}`;
              const field = form.field(`lines.${at}.thing`);
              return (
                <li key={row.id}>
                  <Select
                    bind={field}
                    label={
                      <>
                        What<span className="is-sr-only">, {nth}</span>
                      </>
                    }
                    onChange={event => {
                      const price = thingOf(office, event.target.value)?.price;
                      if (price)
                        form.setValue(`lines.${at}.each`, price.toFixed(2), {
                          shouldValidate: form.formState.isSubmitted,
                        });
                    }}
                  >
                    <option value="">Pick a brush</option>
                    {sold.map(({ id, name }) => (
                      <option key={id} value={id}>
                        {name}
                      </option>
                    ))}
                  </Select>
                  <Input
                    bind={form.field(`lines.${at}.count`)}
                    label={
                      <>
                        How many<span className="is-sr-only">, {nth}</span>
                      </>
                    }
                    inputMode="numeric"
                    autoComplete="off"
                  />
                  <Input
                    bind={form.field(`lines.${at}.each`)}
                    label={
                      <>
                        Each, $<span className="is-sr-only">, {nth}</span>
                      </>
                    }
                    inputMode="decimal"
                    autoComplete="off"
                  />
                  {rows.fields.length > 1 ? (
                    <IconButton
                      type="button"
                      className="is-plain"
                      icon={<Icon name="xmark" />}
                      aria-label={`Take out ${nth}`}
                      onClick={() => {
                        rows.remove(at);
                        setAdded(was => was + 1);
                      }}
                    />
                  ) : null}
                </li>
              );
            })}
          </ul>
          <Button
            type="button"
            onClick={() => {
              rows.append(blank, { shouldFocus: false });
              setAdded(was => was + 1);
            }}
          >
            <Icon name="plus" />
            <span>Another line</span>
          </Button>
          <p className="is-quiet slab-foot">
            Tax isn’t worked out here. If you charge it, add it to the prices.
          </p>
          <div className="foot">
            <FormSubmit
              color="primary"
              isLoading={form.formState.isSubmitting}
              onClick={() => {
                isSendingRef.current = true;
              }}
            >
              <Icon name="paper-plane" />
              <span>Send it</span>
            </FormSubmit>
            <Button
              type="submit"
              aria-disabled={form.formState.isSubmitting || undefined}
              onClick={event => {
                // One press saves once, and not while it's being sent.
                if (form.formState.isSubmitting) event.preventDefault();
                isSendingRef.current = false;
              }}
            >
              Keep as a draft
            </Button>
          </div>
        </Card>
      </Form>
    </>
  );
}

export function InvoiceEdit() {
  const { office } = useWork();
  const { n } = useParams();
  const invoice = office.invoices.find(each => String(each.n) === n);
  const isGone = n !== undefined && (!invoice || invoice.sent !== null);
  useTitle(n ? `Finish invoice ${n}` : 'New invoice');
  // A draft that's sent from here stays up until the page moves on.
  const [wasDraft] = useState(invoice?.sent === null);
  if (isGone && !wasDraft)
    return (
      <Gone
        title={`There’s no draft ${n}`}
        words="It may have been sent already."
        back={{ to: '/invoices', name: 'See all invoices' }}
      />
    );
  return <Edit key={n ?? 'new'} {...(invoice ? { invoice } : {})} />;
}
