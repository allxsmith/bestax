import { useState, useSyncExternalStore, type ReactNode } from 'react';
import {
  Link as RouterLink,
  data,
  useLoaderData,
  useNavigate,
  useSearchParams,
  type LoaderFunctionArgs,
} from 'react-router';
import {
  Block,
  Box,
  Breadcrumb,
  Column,
  Columns,
  Container,
  CopyButton,
  Flex,
  Icon,
  Modal,
  Paragraph,
  SegmentedControl,
  Section,
  Span,
  Strong,
  Tag,
  Title,
  Toast,
} from '@allxsmith/bestax-bulma';
import { useAccount, useChances, useMoved } from '../account.ts';
import { Callout, StatusTag } from '../blocks/fintech-kit';
import { useLive } from '../blocks/live-data';
import { OrderBook } from '../blocks/order-book';
import { SectionBox } from '../blocks/section-box';
import {
  ChanceChart,
  RangePicker,
  firstRange,
} from '../composites/ChanceChart.tsx';
import { LineChance, MarketLine } from '../composites/MarketCard.tsx';
import { PositionCard, ResultCard } from '../composites/Holding.tsx';
import { Rules } from '../composites/Rules.tsx';
import { Talk } from '../composites/Talk.tsx';
import { useSay } from '../composites/useSay.tsx';
import {
  Ticket,
  useDraft,
  type Done,
  type Draft,
  type SetDraft,
} from '../composites/Ticket.tsx';
import { titleOf, count, price, volume } from '../composites/format.ts';
import {
  Fact,
  OutcomeTile,
  Points,
  TopicTile,
  WatchButton,
  YesNo,
} from '../composites/marks.tsx';
import { ago, dateAndHour, longDate } from '../data/dates.ts';
import { bookOf, costs, type Side } from '../data/engine.ts';
import {
  OPEN,
  TOPICS,
  isGroup,
  marketOf,
  outcomeName,
  volumeOf,
  type Market,
} from '../data/markets.ts';
import { sellable } from '../data/orders.ts';
import { asYes, tradesOf } from '../data/trades.ts';

export function marketLoader({ params }: LoaderFunctionArgs) {
  const market = marketOf(params.id);
  if (!market) throw data("That market isn't here.", { status: 404 });
  return { id: market.id };
}

/** One market. Another, or the same one opened on another side, starts afresh. */
export function MarketPage() {
  const { id } = useLoaderData<typeof marketLoader>();
  const [query] = useSearchParams();
  const market = marketOf(id)!;
  return market.result ? (
    <Over key={id} market={market} />
  ) : (
    <Trading key={`${id}?${query}`} market={market} />
  );
}

function Crumbs({ market }: { market: Market }) {
  const { label } = TOPICS[market.topic];
  return (
    <Breadcrumb size="small" mb="4">
      <li>
        <RouterLink to="/">Markets</RouterLink>
      </li>
      <li>
        <RouterLink to={`/?topic=${market.topic}`}>{label}</RouterLink>
      </li>
      <li className="is-active">
        <a aria-current="page">{market.place}</a>
      </li>
    </Breadcrumb>
  );
}

function Header({ market }: { market: Market }) {
  const { label, icon, color } = TOPICS[market.topic];
  const { result, closes, live } = market;
  return (
    <Flex gap="2" alignItems="flex-start" mb="5" flexWrap="wrap">
      <Block mb="0" displayMobile="none">
        <TopicTile market={market} size="large" />
      </Block>
      <Block mb="0" flexGrow="1" style={{ flexBasis: '18rem' }}>
        <Flex gap="1" flexWrap="wrap" mb="2">
          <StatusTag color={color} icon={icon}>
            {label}
          </StatusTag>
          <Tag>
            <Icon name="location-dot" size="small" />
            <Span>{market.place}</Span>
          </Tag>
          {isGroup(market) && (
            <StatusTag color="link" icon="list-ol">
              {`${market.outcomes.length} answers`}
            </StatusTag>
          )}
          {live && (
            <StatusTag color="danger" icon="circle-dot">
              Live
            </StatusTag>
          )}
          {result && (
            <StatusTag color="success" icon="circle-check">
              Resolved
            </StatusTag>
          )}
        </Flex>
        <Title as="h1" textSize="3" mb="2">
          {titleOf(market)}
        </Title>
        <Flex gap="2" flexWrap="wrap" textColor="grey" textSize="7">
          <Span>
            <Icon name="chart-simple" size="small" /> {volume(volumeOf(market))}{' '}
            vol
          </Span>
          <Span>
            <Icon name={result ? 'flag-checkered' : 'clock'} size="small" />{' '}
            {result
              ? `Resolved ${longDate(closes)}`
              : live
                ? `Closes ${dateAndHour(closes)}`
                : `Closes ${longDate(closes)}`}
          </Span>
          <Span>
            <Icon name="users" size="small" /> {count(market.traders)} traders
          </Span>
        </Flex>
      </Block>
      <Flex gap="1">
        <WatchButton market={market} />
        <CopyButton
          value={window.location.href.replace(/\?.*/, '')}
          showLabel={false}
          labels={{ copy: 'Copy the link' }}
        />
      </Flex>
    </Flex>
  );
}

/** The chance now and over time, and what each side costs. */
function Chance({ market }: { market: Market }) {
  const { tick } = useLive();
  const [chance] = useChances(market);
  const [move] = useMoved(market);
  const [range, setRange] = useState(firstRange(market));
  const [last] = tradesOf(market, tick);
  const group = isGroup(market);
  return (
    <Box p="0" mb="5">
      <Flex
        alignItems="flex-end"
        justifyContent="space-between"
        flexWrap="wrap"
        gap="1.5"
        p="5"
        pb="3"
      >
        {group ? (
          <Title as="h2" textSize="5" mb="0">
            The chance of each
          </Title>
        ) : (
          <Block mb="0">
            <Paragraph textColor="grey" textSize="7">
              Chance of Yes
            </Paragraph>
            <Flex alignItems="baseline" gap="1.5">
              <Span
                textSize="1"
                textWeight="bold"
                textColor="primary"
                colorShade="on-scheme"
                style={{ lineHeight: 1 }}
              >
                {chance}%
              </Span>
              <Points value={move} suffix="today" />
            </Flex>
          </Block>
        )}
        <RangePicker market={market} value={range} onChange={setRange} />
      </Flex>
      <Block px="4" pb="4" mb="0">
        <ChanceChart market={market} range={range} />
      </Block>
      {!group && (
        <Flex
          justifyContent="space-between"
          flexWrap="wrap"
          gap="2"
          px="5"
          py="4"
          style={{
            background: 'var(--bulma-scheme-main-bis)',
            borderRadius: '0 0 var(--bulma-box-radius) var(--bulma-box-radius)',
          }}
        >
          <Fact label="Yes">{price(costs(chance, 'yes'))}</Fact>
          <Fact label="No">{price(costs(chance, 'no'))}</Fact>
          <Fact label="Spread">1¢</Fact>
          <Fact label="Last trade">{last ? ago(last.minutes) : 'None'}</Fact>
        </Flex>
      )}
    </Box>
  );
}

/** Every answer, with its chance, its move and its two prices. */
function Answers({
  market,
  draft,
  set,
}: {
  market: Market;
  draft: Draft;
  set: SetDraft;
}) {
  const chances = useChances(market);
  const moves = useMoved(market);
  return (
    <SectionBox icon="list-ol" title="Answers" flush mb="5">
      <Flex as="ul" role="list" flexDirection="column" pb="3">
        {market.outcomes.map(({ id, name, short }, at) => (
          <li key={id}>
            <Flex
              alignItems="center"
              flexWrap="wrap"
              gap="1.5"
              px="5"
              py="3"
              style={{
                background:
                  draft.outcome === at
                    ? 'var(--bulma-scheme-main-bis)'
                    : undefined,
              }}
            >
              <OutcomeTile short={short} at={at} />
              <Block mb="0" flexGrow="1">
                <Strong display="block">{name}</Strong>
                <Span textColor="grey" textSize="7">
                  {volume(market.volumes[at])} vol
                </Span>
              </Block>
              <Block mb="0" textAlign="right">
                <Strong textSize="5" display="block">
                  {chances[at]}%
                </Strong>
                <Span textSize="7">
                  <Points value={moves[at]} />
                </Span>
              </Block>
              <Block mb="0" style={{ flex: '0 1 13rem', minWidth: '11rem' }}>
                <YesNo
                  chance={chances[at]}
                  about={name}
                  picked={draft.outcome === at ? draft.side : undefined}
                  onPick={side => set({ action: 'buy', outcome: at, side })}
                />
              </Block>
            </Flex>
          </li>
        ))}
      </Flex>
    </SectionBox>
  );
}

/** The orders waiting on one side, whose prices fill in the ticket. */
function Book({
  market,
  outcome,
  set,
}: {
  market: Market;
  outcome: number;
  set: SetDraft;
}) {
  const { tick } = useLive();
  const [side, setSide] = useState<Side>('yes');
  const chance = useChances(market)[outcome];
  const chosen = market.outcomes[outcome];
  const { asks, bids } = bookOf(chosen, chance, tick, side);
  const trade = tradesOf(market, tick).find(t => t.outcome === outcome);
  const yes = trade ? asYes(trade) : chance;
  const name = outcomeName(market, chosen.id);
  return (
    <OrderBook
      mb="5"
      style={{ overflow: 'hidden' }}
      title={name ? `Order book: ${name}` : 'Order book'}
      note="Play orders from the demo's own traders. Pick a price to order at it."
      actions={
        <SegmentedControl
          aria-label="Side of the book"
          size="small"
          value={side}
          onChange={id => setSide(id as Side)}
        >
          <SegmentedControl.Segment value="yes">Yes</SegmentedControl.Segment>
          <SegmentedControl.Segment value="no">No</SegmentedControl.Segment>
        </SegmentedControl>
      }
      // The block lists the best ask last, against the spread.
      asks={asks.toReversed()}
      bids={bids}
      last={price(side === 'yes' ? yes : 100 - yes)}
      spread="1¢"
      labels={{ size: 'Shares' }}
      formatPrice={price}
      formatSize={count}
      formatTotal={total =>
        total.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
      }
      onPick={(level, from) =>
        set({
          action: from === 'ask' ? 'buy' : 'sell',
          type: 'Limit',
          side,
          limit: String(level.price),
        })
      }
    />
  );
}

/** Other markets on the topic or from the place, then the busiest. */
function Related({ market }: { market: Market }) {
  const near = (other: Market) =>
    Number(other.place === market.place) * 2 +
    Number(other.topic === market.topic);
  const others = OPEN.filter(other => other !== market)
    .sort((a, b) => near(b) - near(a) || volumeOf(b) - volumeOf(a))
    .slice(0, 3);
  return (
    <SectionBox icon="link" title="Related markets">
      <Flex as="ul" role="list" flexDirection="column">
        {others.map(other => (
          <MarketLine key={other.id} market={other}>
            <LineChance market={other} />
          </MarketLine>
        ))}
      </Flex>
    </SectionBox>
  );
}

/** A phone's or a tablet's window, with no room for the ticket beside the page. */
const TOUCH = '(max-width: 1023px)';
/** A window with room for the ticket beside the page, all of it at once. */
const TALL = '(min-width: 1024px) and (min-height: 820px)';

const useMedia = (query: string) =>
  useSyncExternalStore(
    changed => {
      const list = window.matchMedia(query);
      list.addEventListener('change', changed);
      return () => list.removeEventListener('change', changed);
    },
    () => window.matchMedia(query).matches
  );

function Trading({ market }: { market: Market }) {
  const [query] = useSearchParams();
  const navigate = useNavigate();
  const account = useAccount();
  const chances = useChances(market);
  const at = Math.max(
    0,
    market.outcomes.findIndex(({ id }) => id === query.get('outcome'))
  );
  const side: Side = query.get('side') === 'no' ? 'no' : 'yes';
  const selling = account && query.get('action') === 'sell';
  const [draft, set] = useDraft(market, {
    outcome: at,
    side,
    ...(selling && {
      action: 'sell',
      amount: String(
        sellable(account, {
          market: market.id,
          outcome: market.outcomes[at].id,
          side,
        }) || ''
      ),
    }),
  });
  const [filled, setFilled] = useState<string>();
  const [say, said] = useSay();
  const [toast, setToast] = useState<{ key: number; text: string }>();
  // A phone has no room for the ticket beside the page, so it opens over it.
  const [open, setOpen] = useState(false);
  const touch = useMedia(TOUCH);
  // A tall one keeps it in view as the page scrolls. It would cover whatever
  // was under it, so the cards go in the page then.
  const stays = useMedia(TALL);
  const cardsBeside = !touch && !stays;
  // A window that grows has the ticket beside the page again.
  if (open && !touch) setOpen(false);
  // What the page's own buttons pick shows in the ticket, wherever that is.
  const pick: SetDraft = change => {
    set(change);
    if (touch) setOpen(true);
  };
  const chosen = market.outcomes[draft.outcome];

  const ticket = (
    <Ticket
      market={market}
      draft={draft}
      set={set}
      onDone={({ text, entry }: Done) => {
        setOpen(false);
        setFilled(entry && `${entry.market}/${entry.outcome}/${entry.side}`);
        setToast(was => ({ key: (was?.key ?? 0) + 1, text }));
        say(text);
      }}
    />
  );
  const position = (
    <PositionCard
      market={market}
      filled={filled}
      onSell={({ outcome, side: held, shares, held: waiting }) => {
        pick({
          action: 'sell',
          type: 'Market',
          outcome,
          side: held,
          amount: String(Math.round((shares - waiting) * 100) / 100),
        });
      }}
    />
  );

  return (
    <Section py="5">
      <Container>
        <Crumbs market={market} />
        <Columns>
          <Column sizeDesktop="8">
            <Header market={market} />
            {!cardsBeside && position}
            <Chance market={market} />
            {isGroup(market) && (
              <Answers market={market} draft={draft} set={pick} />
            )}
            <Book market={market} outcome={draft.outcome} set={pick} />
            <Rules market={market} />
            <Talk market={market} outcome={draft.outcome} />
            {!cardsBeside && <Related market={market} />}
          </Column>
          <Column sizeDesktop="4" displayTouch="none">
            <Block
              mb="4"
              className="ticket-rail"
              style={
                // Under the demo band.
                stays ? { position: 'sticky', top: '3.5rem' } : undefined
              }
            >
              {ticket}
            </Block>
            {cardsBeside && (
              <>
                {position}
                <Related market={market} />
              </>
            )}
          </Column>
        </Columns>
      </Container>
      <PhoneBar>
        <YesNo
          chance={chances[draft.outcome]}
          about={outcomeName(market, chosen.id) ?? market.title}
          size="medium"
          onPick={next => pick({ action: 'buy', side: next })}
        />
      </PhoneBar>
      {open && (
        <Modal
          active
          type="card"
          onClose={() => setOpen(false)}
          modalCardTitle="Trade"
        >
          <Paragraph textWeight="semibold" mb="3">
            {titleOf(market)}
          </Paragraph>
          {ticket}
        </Modal>
      )}
      {said}
      {toast && (
        <Toast
          // The region above says it: one that comes with its words may not be
          // read.
          role="group"
          aria-live="off"
          key={toast.key}
          message={toast.text}
          type="success"
          position="bottom-center"
          actionText="See your portfolio"
          onAction={() => void navigate('/portfolio')}
          onClose={() => setToast(undefined)}
        />
      )}
    </Section>
  );
}

/** A market that has been settled: what the source found, and what it paid. */
function Over({ market }: { market: Market }) {
  const result = market.result!;
  const winner = result.yes ? 'Yes' : 'No';
  return (
    <Section py="5">
      <Container>
        <Crumbs market={market} />
        <Columns>
          <Column sizeDesktop="8">
            <Header market={market} />
            <Callout
              color={result.yes ? 'success' : 'danger'}
              icon={result.yes ? 'circle-check' : 'circle-xmark'}
              title={`Resolved ${winner}`}
            >
              <Paragraph>
                {market.found} {winner} shares paid $1 each, and{' '}
                {result.yes ? 'No' : 'Yes'} shares paid nothing.
              </Paragraph>
              <Paragraph textSize="7" textColor="grey" mt="2">
                Source: {market.source}. Nobody challenged it.
              </Paragraph>
            </Callout>
            <Box p="0" mb="5">
              <Flex justifyContent="space-between" p="5" pb="3" gap="1.5">
                <Fact label="Final chance of Yes">
                  <Span textSize="2" textWeight="bold">
                    {result.yes ? 100 : 0}%
                  </Span>
                </Fact>
                <Fact label="Trading closed">{longDate(market.closes)}</Fact>
              </Flex>
              <Block px="4" pb="4" mb="0">
                <ChanceChart market={market} range="All" />
              </Block>
            </Box>
            <Rules market={market} />
            <Talk market={market} outcome={0} />
          </Column>
          <Column sizeDesktop="4">
            <ResultCard market={market} />
            <Callout color="info" icon="lock" title="Trading is closed">
              <Paragraph textSize="7">
                The order book and the ticket go once a market resolves.
              </Paragraph>
            </Callout>
            <Related market={market} />
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}

/** On a phone the two prices wait at the foot of the window. */
function PhoneBar({ children }: { children: ReactNode }) {
  return (
    <Box
      displayDesktop="none"
      radius="radiusless"
      p="3"
      mb="0"
      display="flex"
      className="phone-bar"
    >
      {children}
    </Box>
  );
}
