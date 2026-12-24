// The order ticket for one market: the order-ticket block with Vanecrest's
// sums, and the dialog that asks before anything is placed. The dialog keeps
// the price it opened with, and the order is filled at that price, so what it
// says is what happens.
import { useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import {
  Block,
  Button,
  DescriptionList,
  Flex,
  Icon,
  Input,
  LinkButton,
  Modal,
  Paragraph,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { marketApi } from '../api.ts';
import { useAccount, useChances, useSignIn } from '../account.ts';
import { Callout, typedAmount, useChange } from '../blocks/fintech-kit';
import { useLive } from '../blocks/live-data';
import {
  OrderTicket,
  type TicketLine,
  type TicketQuick,
} from '../blocks/order-ticket';
import { cashOf, type Action, type Entry } from '../data/account.ts';
import { costs, type Side } from '../data/engine.ts';
import { outcomeName, type Market } from '../data/markets.ts';
import {
  limitProblem,
  quote,
  sellable,
  type OrderRequest,
  type Quote,
} from '../data/orders.ts';
import { titleOf, count, percent, play, price, sideName } from './format.ts';
import { InSide, OutcomeTile, TopicTile, YesNo } from './marks.tsx';
import { StartOver } from './StartOver.tsx';
import { useNextFocus } from './useNextFocus.ts';
import { useSay } from './useSay.tsx';

const TYPES = ['Market', 'Limit'] as const;

export interface Draft {
  action: Action;
  type: (typeof TYPES)[number];
  side: Side;
  /** Which outcome, by its place. */
  outcome: number;
  /** As typed: dollars to spend, or shares to sell. */
  amount: string;
  /** As typed: cents a share. */
  limit: string;
}

export type SetDraft = (change: Partial<Draft>) => void;

/**
 * What the ticket holds. The market's page keeps it, so its book and its rows
 * can fill it in. An amount is dollars on a buy and shares on a sale, and a
 * limit is one contract's price, so a change of action, side or outcome
 * writes both again unless it says what they are.
 */
export function useDraft(
  market: Market,
  start: Partial<Draft>
): [Draft, SetDraft] {
  const account = useAccount();
  const chances = useChances(market);
  const [draft, setDraft] = useState<Draft>({
    action: 'buy',
    type: 'Market',
    side: 'yes',
    outcome: 0,
    amount: '25',
    limit: '',
    ...start,
  });
  const set: SetDraft = change =>
    setDraft(was => {
      const next = { ...was, ...change };
      const turned = next.action !== was.action;
      const moved = next.side !== was.side || next.outcome !== was.outcome;
      if (next.action === 'sell' && (turned || moved)) {
        const outcome = market.outcomes[next.outcome].id;
        const { side } = next;
        const free =
          account && sellable(account, { market: market.id, outcome, side });
        next.amount = String(free || '');
      } else if (turned) {
        next.amount = '25';
      }
      if (next.type === 'Limit' && (turned || moved || was.type !== 'Limit')) {
        next.limit = String(costs(chances[next.outcome], next.side));
      }
      return { ...next, ...change };
    });
  return [draft, set];
}

/** What an order comes to, as the ticket and the dialog both list it. */
function linesOf(
  { action, side, limit }: OrderRequest,
  { fill, waits }: Quote
): TicketLine[] {
  const name = sideName(side);
  if (waits && limit !== undefined) {
    return [
      { label: 'Limit price', value: price(limit) },
      { label: 'Shares', value: count(waits.shares) },
      action === 'buy'
        ? { label: 'Set aside', value: play(waits.cents), strong: true }
        : {
            label: 'You get, if it fills',
            value: play(Math.round(waits.shares * limit)),
            strong: true,
          },
    ];
  }
  if (!fill) return [];
  const average = { label: 'Average price', value: price(fill.average) };
  if (action === 'sell') {
    return [
      average,
      { label: 'You get', value: play(fill.cents), strong: true },
    ];
  }
  // A right share pays a dollar.
  const paid = Math.round(fill.shares * 100);
  return [
    average,
    { label: 'Shares', value: count(fill.shares) },
    { label: `Pays if ${name}`, value: play(paid), strong: true },
    { label: 'Return', value: percent(paid / fill.cents - 1) },
  ];
}

interface Asked {
  order: OrderRequest;
  quote: Quote;
}

export interface Done {
  /** What to say about it. */
  text: string;
  entry?: Entry;
}

export function Ticket({
  market,
  draft,
  set,
  onDone,
}: {
  market: Market;
  draft: Draft;
  set: SetDraft;
  /** The order went through. */
  onDone: (done: Done) => void;
}) {
  const account = useAccount();
  const { tick } = useLive();
  const chances = useChances(market);
  const navigate = useNavigate();
  const signUp = useSignIn('sign-up');
  const [say, said] = useSay();
  const [asked, setAsked] = useState<Asked>();
  const ticketRef = useRef<HTMLDivElement>(null);
  const focusNext = useNextFocus();
  // Whether the amount was sent empty, which isn't wrong until then.
  const [sentEmpty, setSentEmpty] = useState(false);
  const { action, type, side, outcome, amount, limit } = draft;
  const chosen = market.outcomes[outcome];
  const group = outcomeName(market, chosen.id);
  const buying = action === 'buy';

  const typed = typedAmount(amount);
  const order: OrderRequest = {
    action,
    market: market.id,
    outcome: chosen.id,
    side,
    amount: buying ? Math.round(typed * 100) : typed,
    limit: type === 'Limit' ? typedAmount(limit) : undefined,
    tick,
  };
  const badPrice =
    order.limit === undefined ? undefined : limitProblem(order.limit);
  const quoted = badPrice ? {} : quote(account, order);
  const free = account ? sellable(account, order) : 0;
  const cash = account ? cashOf(account) : 0;
  const most = buying ? cash / 100 : free;

  const missing = buying ? 'Enter an amount.' : 'Enter a number of shares.';
  const problem = !amount.trim()
    ? sentEmpty
      ? missing
      : undefined
    : Number.isNaN(typed)
      ? buying
        ? 'Write dollars as 25 or 25.50.'
        : 'Write shares as 40 or 40.32.'
      : quoted.problem;
  const ready = Boolean(quoted.fill || quoted.waits);
  const over = buying && account !== null && order.amount > cash;

  const write = (value: number) =>
    String(Math.min(most, Math.round(value * 100) / 100));
  const quick: TicketQuick[] = buying
    ? [
        ...[1, 10, 50].map(more => ({
          label: `+$${more}`,
          amount: account
            ? write((typed || 0) + more)
            : String((typed || 0) + more),
        })),
        ...(account ? [{ label: 'Max', amount: String(most) }] : []),
      ]
    : [25, 50, 100].map(share => ({
        label: share === 100 ? 'All' : `${share}%`,
        amount: write((free * share) / 100),
      }));

  const verb = buying ? 'Buy' : 'Sell';

  return (
    <div ref={ticketRef}>
      <OrderTicket
        label={`Trade: ${market.title}`}
        side={action}
        onSide={id => set({ action: id as Action })}
        types={TYPES}
        type={type}
        onType={name => set({ type: name as Draft['type'] })}
        amountLabel={buying ? 'Amount' : 'Shares'}
        balance={
          account && (
            <>
              {buying ? 'Play balance ' : 'You hold '}
              <Strong>{buying ? play(cash) : count(free)}</Strong>
            </>
          )
        }
        amount={amount}
        onAmount={value => {
          setSentEmpty(false);
          set({ amount: value });
        }}
        problem={problem}
        prefix={buying ? '$' : undefined}
        quick={quick}
        share={account && most > 0 ? ((typed || 0) / most) * 100 : undefined}
        onShare={share => set({ amount: write((most * share) / 100) })}
        summary={linesOf(order, quoted)}
        submit={
          !account
            ? 'Sign up to trade'
            : ready
              ? buying
                ? `Buy ${sideName(side)} for ${play(order.amount)}`
                : `Sell ${count(order.amount)} ${sideName(side)}`
              : `${verb} ${sideName(side)}`
        }
        // It isn't disabled while there's something to fix: Enter would then do
        // nothing, without a word to a screen reader.
        onSubmit={() => {
          if (!account) return void navigate(signUp);
          if (ready) return setAsked({ order, quote: quoted });
          setSentEmpty(!amount.trim());
          say(badPrice ?? problem ?? missing);
        }}
        notice="Orders spend your play balance and fill against the demo's own book."
      >
        <Block mb="4">
          {group && (
            <Flex alignItems="center" gap="1" mb="3">
              <OutcomeTile short={chosen.short} at={outcome} />
              <Strong>{group}</Strong>
            </Flex>
          )}
          <Paragraph textWeight="semibold" mb="2">
            Outcome
          </Paragraph>
          <YesNo
            chance={chances[outcome]}
            about={group ?? market.title}
            picked={side}
            onPick={next => set({ side: next })}
            size="medium"
          />
          {type === 'Limit' && (
            <Input
              label="Limit price, in cents"
              message={
                badPrice ??
                (buying
                  ? `Buys at ${limit}¢ or less, now or when the price comes.`
                  : `Sells at ${limit}¢ or more, now or when the price comes.`)
              }
              messageColor={badPrice ? 'danger' : undefined}
              mt="4"
              inputMode="numeric"
              autoComplete="off"
              value={limit}
              color={badPrice ? 'danger' : undefined}
              aria-invalid={badPrice ? true : undefined}
              onChange={event => set({ limit: event.target.value })}
            />
          )}
        </Block>
      </OrderTicket>
      {said}
      {over && (
        <OutOfMoney
          say={say}
          onStart={() =>
            focusNext(() =>
              ticketRef.current?.querySelector('.start-over')
                ? undefined
                : ticketRef.current?.querySelector<HTMLElement>(
                    'input[inputmode="decimal"]'
                  )
            )
          }
        />
      )}
      {asked && (
        <Confirm
          asked={asked}
          market={market}
          onClose={() => setAsked(undefined)}
          onDone={done => {
            setAsked(undefined);
            set({ amount: buying ? '25' : '' });
            onDone(done);
          }}
        />
      )}
    </div>
  );
}

/** Under a ticket that asks for more than there is: the balance, put back. */
function OutOfMoney({
  say,
  onStart,
}: {
  say: (text: string) => void;
  /** It has been asked for, and will take this off the page if it's enough. */
  onStart: () => void;
}) {
  const { busy, error, run } = useChange();
  const [asking, setAsking] = useState(false);
  const startOver = async () => {
    onStart();
    if (await run(() => marketApi.reset(true))) {
      say('Started over. Your play balance is $1,000.00.');
    }
  };
  return (
    <>
      <Paragraph textSize="7" mt="3" textAlign="centered">
        {error ? <Span role="alert">{error} </Span> : 'Out of play money? '}
        <LinkButton
          type="button"
          className="start-over"
          // `disabled` would take the focus off it.
          aria-disabled={busy || undefined}
          onClick={() => {
            if (!busy) setAsking(true);
          }}
        >
          Start over with $1,000.00
        </LinkButton>
      </Paragraph>
      <StartOver
        asking={asking}
        onClose={() => setAsking(false)}
        onStart={() => void startOver()}
      />
    </>
  );
}

const Row = ({
  label,
  children,
}: {
  label: ReactNode;
  children: ReactNode;
}) => (
  <DescriptionList.Item
    label={label}
    value={
      <Block mb="0" textAlign="right">
        {children}
      </Block>
    }
  />
);

function Confirm({
  asked,
  market,
  onClose,
  onDone,
}: {
  asked: Asked;
  market: Market;
  onClose: () => void;
  onDone: (done: Done) => void;
}) {
  const { busy, error, run } = useChange();
  const { order } = asked;
  const { fill } = asked.quote;
  const buying = order.action === 'buy';
  const group = outcomeName(market, order.outcome);
  const named = [group, sideName(order.side)].filter(Boolean).join(' ');

  async function place() {
    let entry: Entry | undefined;
    const went = await run(async () => {
      entry = (await marketApi.place(order)).entry;
    });
    if (!went) return;
    onDone({
      entry,
      text: entry
        ? `${buying ? 'Bought' : 'Sold'} ${count(entry.shares)} ${named} at ${price(entry.cents / entry.shares)} for ${play(entry.cents)} of play money.`
        : `Your order for ${named} waits at ${price(order.limit ?? 0)}.`,
    });
  }

  return (
    <Modal
      active
      // The rail the ticket sits in is sticky, so a layer of its own.
      portal
      type="card"
      onClose={onClose}
      modalCardTitle="Confirm your order"
      modalCardFoot={
        <Flex justifyContent="flex-end" gap="1" flexGrow="1">
          <Button onClick={onClose}>Cancel</Button>
          <Button color="primary" isLoading={busy} onClick={() => void place()}>
            <Icon name="check" />
            <Span>Confirm and {buying ? 'buy' : 'sell'}</Span>
          </Button>
        </Flex>
      }
    >
      <Flex gap="1.5" mb="4">
        <TopicTile market={market} />
        <Block mb="0">
          <Strong>{titleOf(market)}</Strong>
          <Paragraph textSize="7" textColor="grey">
            {fill
              ? 'Fills now, at the best prices in the book. The price is held while you decide.'
              : 'Waits in the book until its price comes. You can cancel it in your portfolio.'}
          </Paragraph>
        </Block>
      </Flex>
      <DescriptionList orientation="horizontal" mb="4">
        <Row label={buying ? 'You buy' : 'You sell'}>
          <InSide side={order.side}>{named}</InSide>
        </Row>
        <Row label={buying ? 'Amount' : 'Shares'}>
          {buying ? play(order.amount) : count(order.amount)}
        </Row>
        {linesOf(order, asked.quote).map(({ label, value, strong }, k) => (
          <Row key={k} label={label}>
            {strong ? <Strong textSize="5">{value}</Strong> : value}
          </Row>
        ))}
        {buying && <Row label="Most you can lose">{play(order.amount)}</Row>}
      </DescriptionList>
      <Callout color="warning" icon="flask" title="Demo, no real money.">
        <Paragraph textSize="7">
          This moves play money only, and nothing you do here can be paid out.
        </Paragraph>
      </Callout>
      {error && (
        <Callout
          color="danger"
          icon="circle-exclamation"
          title={error}
          role="alert"
        />
      )}
    </Modal>
  );
}
