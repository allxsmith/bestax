import type { Entry, Invoice, Office, OfficeService } from '../office';
import { stateOf, thingOf, totalOf } from '../reading';
import { daysOn, firstName, listed, monthDay, workdaysOn } from '../write';
import { demoReceipt, hazelmoor } from './hazelmoor';

/** As a server would, it takes a moment and can't be reached without a network. */
async function reach(after = 0) {
  // A test gives this, to hold an answer back for as long as it likes.
  const { holdService } = globalThis as { holdService?: () => Promise<void> };
  await holdService?.();
  if (after) await new Promise(done => setTimeout(done, after));
  if (!navigator.onLine) throw new Error('There’s no network');
}
const A_MOMENT = 120;

/**
 * An office with nothing behind it. It stands still on one morning, keeps what
 * you change, and starts over when the page is loaded again.
 */
export function inMemory(): OfficeService {
  let office = hazelmoor();
  let isFirst = true;
  const watchers = new Set<(office: Office) => void>();
  const change = (next: Partial<Office>) => {
    office = { ...office, ...next, revision: office.revision + 1 };
    for (const watcher of watchers) watcher(office);
  };
  const entry = (what: string): Entry => ({
    date: office.now.date,
    what,
    who: office.you,
  });
  const withThing = (
    id: string,
    next: (thing: Office['stock'][number]) => Partial<Office['stock'][number]>
  ) =>
    office.stock.map(thing =>
      thing.id === id ? { ...thing, ...next(thing) } : thing
    );
  const invoiceOf = (n: number) => {
    const invoice = office.invoices.find(each => each.n === n);
    if (!invoice) throw new Error(`There’s no invoice ${n}`);
    return invoice;
  };
  const withInvoice = (next: Invoice) =>
    office.invoices.map(each => (each.n === next.n ? next : each));

  return {
    async read() {
      // Only the first visit waits, so a change shows as soon as it's made.
      await reach(isFirst ? A_MOMENT : 0);
      isFirst = false;
      return office;
    },
    watch(onChange) {
      watchers.add(onChange);
      return () => watchers.delete(onChange);
    },

    async move(id, to) {
      await reach();
      change({
        bills: office.bills.map(bill => {
          if (bill.id !== id) return bill;
          const { movedFrom = bill.day, ...rest } = bill;
          return to === movedFrom
            ? { ...rest, day: to }
            : { ...rest, day: to, movedFrom };
        }),
      });
    },

    async order({ thing: id, count, extra, payOn }) {
      await reach();
      const thing = thingOf(office, id)!;
      const supplier = office.suppliers.find(
        each => each.id === thing.supplier
      );
      const unit = thing.unit ? ` ${thing.unit}` : '';
      const day = workdaysOn(office.now.date, thing.lead);
      const stock = withThing(id, ({ coming, story }) => ({
        coming: coming
          ? {
              count: coming.count + count,
              day: coming.day > day ? coming.day : day,
            }
          : { count, day },
        story: [
          entry(
            `${count}${unit} ${supplier ? `ordered from ${supplier.name}` : 'asked for from the workshop'}`
          ),
          ...story,
        ],
      }));
      if (!supplier || !payOn) return change({ stock });
      change({
        stock,
        bills: [
          ...office.bills,
          {
            id: `order-${office.bills.length}`,
            short: thing.name.split(' ')[0]!,
            full: `${supplier.name}, ${thing.many}`,
            amount: count * thing.cost + supplier.shipping + extra,
            day: payOn,
            latest: daysOn(office.now.date, supplier.terms),
            brings: { what: thing.many, day },
          },
        ],
      });
    },

    async startCount() {
      await reach();
      change({
        count: {
          started: office.now.date,
          shelves: [...office.stock]
            .sort((a, b) => a.at.localeCompare(b.at))
            .map(({ id, on }) => ({ thing: id, expected: on, got: null })),
        },
      });
    },
    async count(thing, got) {
      await reach();
      if (!office.count) throw new Error('Nothing is being counted');
      change({
        count: {
          ...office.count,
          shelves: office.count.shelves.map(shelf =>
            shelf.thing === thing ? { ...shelf, got } : shelf
          ),
        },
      });
    },
    async finishCount(why) {
      await reach();
      const shelves = office.count?.shelves ?? [];
      change({
        count: null,
        stock: office.stock.map(thing => {
          const shelf = shelves.find(each => each.thing === thing.id);
          if (!shelf || shelf.got === null) return thing;
          const gap = shelf.got - shelf.expected;
          const what = !gap
            ? 'as expected'
            : `${Math.abs(gap)} ${gap < 0 ? 'missing' : 'more'}. ${why[thing.id] ?? ''}`;
          return {
            ...thing,
            // What came and went since the count began still counts.
            on: Math.max(0, thing.on + gap),
            story: [
              entry(`Counted: ${shelf.got}, ${what}`.trim()),
              ...thing.story,
            ],
          };
        }),
      });
    },

    async write({ n, ...draft }, isSent) {
      await reach();
      const was = n === undefined ? undefined : invoiceOf(n);
      const next = was?.n ?? Math.max(...office.invoices.map(i => i.n)) + 1;
      const now: Invoice = {
        ...(was ?? {
          reminded: [],
          startedBy: office.you,
          story: [entry('Started')],
        }),
        ...draft,
        n: next,
        sent: isSent ? office.now.date : null,
      };
      if (isSent) now.story = [entry('Sent'), ...now.story];
      else if (was) now.story = [entry('Changed'), ...now.story];
      change({
        invoices: was ? withInvoice(now) : [...office.invoices, now],
      });
      return next;
    },
    async remind(n) {
      await reach();
      const invoice = invoiceOf(n);
      change({
        invoices: withInvoice({
          ...invoice,
          reminded: [...invoice.reminded, office.now.date],
          story: [entry('Reminder sent'), ...invoice.story],
        }),
      });
    },
    async note(n, what) {
      await reach();
      const invoice = invoiceOf(n);
      change({
        invoices: withInvoice({
          ...invoice,
          story: [entry(what), ...invoice.story],
        }),
      });
    },
    async setPaid(n, isPaid) {
      await reach();
      const invoice = invoiceOf(n);
      const wasPaid = stateOf(office, invoice) === 'paid';
      if (wasPaid === isPaid) return;
      const { paid: _, ...rest } = invoice;
      const amount = totalOf(invoice.lines);
      change({
        bank: office.bank + (isPaid ? amount : -amount),
        invoices: withInvoice({
          ...rest,
          ...(isPaid ? { paid: office.now.date } : {}),
          story: [
            entry(isPaid ? 'Paid' : 'Not paid after all'),
            ...invoice.story,
          ],
        }),
      });
    },

    async approve(ns, payOn, parts) {
      await reach();
      change({
        claims: office.claims.map(claim =>
          ns.includes(claim.n)
            ? {
                ...claim,
                state: 'approved',
                payOn,
                ...(parts ? { parts } : {}),
                story: [
                  entry(
                    `Approved${parts ? `, split between ${listed(parts.map(({ kind }) => kind.toLowerCase()))}` : ''}, to be paid ${monthDay(payOn)}`
                  ),
                  ...claim.story,
                ],
              }
            : claim
        ),
      });
    },
    async sendBack(n, why) {
      await reach();
      change({
        claims: office.claims.map(claim =>
          claim.n === n
            ? {
                ...claim,
                state: 'back',
                story: [
                  entry(
                    `Sent back to ${firstName(office.people.find(({ id }) => id === claim.who)!.name)}: “${why}”`
                  ),
                  ...claim.story,
                ],
              }
            : claim
        ),
      });
    },
    async claim(draft) {
      await reach();
      const n = Math.max(...office.claims.map(each => each.n)) + 1;
      change({
        claims: [
          ...office.claims,
          {
            ...draft,
            n,
            state: 'waiting',
            story: [
              {
                date: office.now.date,
                what: draft.receipt
                  ? 'Sent from a phone'
                  : 'Sent without a receipt',
                who: draft.who,
              },
            ],
          },
        ],
      });
      return n;
    },
    async readReceipt() {
      await reach(A_MOMENT);
      // The demo never opens the picture. It reads the same receipt each time.
      return demoReceipt;
    },
  };
}
