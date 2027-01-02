# Back office

A back office for a small firm's stock, invoices and expenses, built with
[bestax](https://bestax.io). Its name here is Pegline. Four weeks of the bank
account is one washing line: bills are papers that pull it down, money coming
in is a pole that holds it up, and a late payer's pole lies on the ground. So
you see the day the money won't stretch, and who to chase.

Hazelmoor Brush Works, its five people, its customers and its suppliers are made
up. It's always the morning of Monday, October 4, 2027 there. Nothing here is tax
or accounting advice.

## Run it

```bash
npm install && npm run dev
```

Inside the bestax repository, `pnpm --filter @allxsmith/bestax-docs template dev back-office`.

## What's in it

- **The line**: the bank day by day, what would keep it off the ground, what's on
  your desk, money in and out, and what's owed
- **Stock**: how long each thing lasts, drawn as a brush that loses a bristle a day,
  with a page for each thing, a count and an order
- **Invoices**: who is late, a reminder ready to send, one to write, and a paper
  that prints by itself
- **Expenses**: each claim beside its receipt and the rule it breaks, to approve,
  send back or split, and the page a worker claims from

Press Ctrl+K, or Command+K on a Mac, to find anything.

## Put your own books behind it

Every page reads and changes one office through `OfficeService` in
`src/office.ts`. The one here keeps everything in memory (`src/mocks/memory.ts`)
and starts over when you load the page again. Write the same interface over your
own server, and put it in `src/service.ts`:

```ts
import type { Office, OfficeService } from './office';

const post = (path: string, body: object) =>
  fetch(`/api/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }).then(answer => {
    if (!answer.ok) throw new Error(answer.statusText);
    return answer.json();
  });

const read = (): Promise<Office> =>
  fetch('/api/office').then(answer => {
    if (!answer.ok) throw new Error(answer.statusText);
    return answer.json();
  });

export const service: OfficeService = {
  read,
  watch(onChange) {
    // A read that fails is tried again next time.
    const timer = setInterval(
      () => void read().then(onChange, () => {}),
      15_000
    );
    return () => clearInterval(timer);
  },
  move: (bill, to) => post('move', { bill, to }),
  setPaid: (n, isPaid) => post('paid', { n, isPaid }),
  approve: (ns, payOn, parts) => post('approve', { ns, payOn, parts }),
  // and the rest of the changes, the same way
};
```

The server raises the office's `revision` with each change, and the pages keep
the higher one.

A change that throws shows a message, and the page stays as it was. Turn the
network off to see it, since the office in memory does the same. What's left in
the bank, what runs out and which rule a claim breaks are worked out from the
office in `src/reading.ts`, so a server only keeps what was written down.

`readReceipt` is given the picture a worker took. The demo never opens it and
reads the same receipt each time, so put your own reader there.

## Images

There are no image files but the favicon, which was written by hand as code. The
washing line, the brushes and the receipts are components in `src/composites`,
drawn for this template from the data, with no photo or other image as an input.
See `image-provenance.json`.

## License

MIT, see `LICENSE`. The font, Special Gothic, is under the SIL Open Font License
and comes from its own package.
