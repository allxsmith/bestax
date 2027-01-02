# Tricklewell, an Ethereum test faucet

A site that hands out test ETH, half a coin a day to each person. It's built with
[bestax](https://bestax.io), React components for Bulma v1, and its charts with bestax-charts.
Three valves sit along a pipe, and each step of a claim opens one: sign in, pass a human check, give
an address. Then the water runs from the tank into the bucket.

**It's a demo, and no coins are sent.** Tricklewell isn't a faucet you can use. Every address,
claim and balance in it is invented, and nothing you type leaves your browser. There's no wallet
code and no blockchain package in it, and no page ever asks for a key or a recovery phrase.

- **Claim:** the tank and what is left in it, the three steps, when the tank usually runs out, the
  latest claims, the rules and some questions.
- **Claims:** four weeks of payouts, found by address or number, and how long they took.
- **One claim:** what happened to it, a step at a time.
- **Rules and questions**, and **Privacy**, with sample words to change.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev eth-faucet`, which writes the project out with
its blocks and scenes, installs it and starts it.

## Try every state

**Try every state**, under the steps, makes each part of the faucet misbehave: an account that is too
new, a check that fails, a payout that is slow, a tank that is empty, and the rest. Only the demo
needs it. To take it out, delete `<TryEveryState />` and its import in `src/pages/Home.tsx`, then
`src/composites/TryEveryState.tsx`.

The demo's clock starts at the same minute each time. Once the numbers are yours, make `IS_LIVE` true
in `src/clock.ts`, and the site goes by the real time.

## Make it a real faucet

Three parts do everything the page can't: the sign-in, the human check and the payout. Each is a
type in `src/fittings/types.ts`, and `src/fittings/index.ts` says which ones the site uses:

```ts
export const fittings: Fittings = {
  signIn: mockSignIn,
  humanCheck: mockHumanCheck,
  payout: mockPayout,
};
```

To plug in your own, write an object of that type and put it in place of a mock. The pages don't
change. A part says no by throwing a `Refusal` with a reason, and the page has the words for it.

**The payout belongs on a server.** It holds the faucet's key, and anyone can read what runs in a
browser. The server also has to check the sign-in, the human check's proof and the limits itself,
since a script can skip the page. This is what a payout that asks one could look like. It's an
example only: nothing in the template uses it, and it hasn't been run against a server.

```ts
import { Refusal, type Claim, type Payout, type Reason } from './types.ts';

async function ask<T>(path: string, body?: object): Promise<T> {
  const answer = await fetch(`/api/faucet${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
    // The pages wait for as long as a part takes, so give up here.
    signal: AbortSignal.timeout(15_000),
  }).catch(() => {
    throw new Refusal('not-answering');
  });
  const data = await answer.json().catch(() => ({}));
  if (answer.ok) return data as T;
  const { reason, until } = data as { reason?: Reason; until?: string };
  throw new Refusal(
    reason ?? 'not-answering',
    until ? new Date(until) : undefined
  );
}

// JSON carries dates as text, and has no Infinity.
const date = (text?: Date) => text && new Date(text);
const claimOf = (claim: Claim): Claim => ({
  ...claim,
  askedAt: new Date(claim.askedAt),
  sentAt: date(claim.sentAt),
  inBlockAt: date(claim.inBlockAt),
  settledAt: date(claim.settledAt),
});

export const serverPayout: Payout = {
  send: async order => claimOf(await ask<Claim>('/claims', order)),
  async claim(id) {
    const claim = await ask<Claim | null>(`/claims/${encodeURIComponent(id)}`);
    return claim && claimOf(claim);
  },
  async claims({ find = '', days, from, count }) {
    const query = new URLSearchParams({
      find,
      days: `${days}`,
      from: `${from}`,
      count: `${count}`,
    });
    const page = await ask<{ claims: Claim[]; total: number }>(
      `/claims?${query}`
    );
    return { ...page, claims: page.claims.map(claimOf) };
  },
  async level() {
    const level = await ask<Awaited<ReturnType<Payout['level']>>>('/level');
    return { ...level, refillsAt: new Date(level.refillsAt) };
  },
  async activity() {
    const day = await ask<Awaited<ReturnType<Payout['activity']>>>('/activity');
    return {
      ...day,
      days: day.days.map(one => ({
        ...one,
        day: new Date(one.day),
        ranOutAt: date(one.ranOutAt),
      })),
      took: day.took.map(one => ({
        ...one,
        upToSeconds: one.upToSeconds ?? Infinity,
      })),
    };
  },
};
```

Step 3 checks that an address has the right shape, `0x` and 40 more letters and numbers. An
address's capital letters also carry a checksum, which takes a hashing library to read, so check
that on your server before you send anything.

The names, the rules, the questions and the privacy page's words are in `src/site.ts`, and the
colors are at the top of `src/index.css` and in `src/palette.ts`.

## Images

The water tower and the kingfisher are the water-tower and kingfisher scenes of the bestax scene
library, drawn as code. Press the kingfisher. The pipe, the valves, the bucket, the hills and
Tricklewell's mark are inline SVG drawn for this template, and the favicon is the same mark in a
hand-written file, which `image-provenance.json` records. The charts are drawn by bestax-charts from
the data, and the icons are Font Awesome's free set.

## License

MIT, as `LICENSE` says.
