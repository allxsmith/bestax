// Under a market: its trades as they come, who holds the most of it, and what
// people say about it.
import { useState, type FormEvent } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Block,
  Box,
  Button,
  EmptyState,
  Flex,
  Icon,
  Link,
  Paragraph,
  Span,
  Strong,
  Tabs,
  TextArea,
} from '@allxsmith/bestax-bulma';
import { marketApi } from '../api.ts';
import { useAccount, useSignIn, useSummary } from '../account.ts';
import { ActivityFeed } from '../blocks/activity-feed';
import { useSession } from '../blocks/auth-kit';
import { useChange } from '../blocks/fintech-kit';
import { useLive } from '../blocks/live-data';
import { ago } from '../data/dates.ts';
import { isGroup, type Market } from '../data/markets.ts';
import { PEOPLE } from '../data/people.ts';
import { holdersOf, tradesOf, type Holder } from '../data/trades.ts';
import { count } from './format.ts';
import { useComments } from './MarketCard.tsx';
import { PersonMark, SideTag } from './marks.tsx';
import { tradeEvent } from './tradeEvents.tsx';
import { useSay } from './useSay.tsx';

const FIRST = 5;

function Trades({ market }: { market: Market }) {
  const { tick } = useLive();
  const [all, setAll] = useState(false);
  const trades = tradesOf(market, tick);
  if (!trades.length) {
    return <EmptyState icon="lock" title="Trading is closed" py="6" />;
  }
  return (
    <>
      <ActivityFeed
        live
        variant="list"
        events={trades
          .slice(0, all ? undefined : FIRST)
          .map(trade => tradeEvent(trade))}
      />
      <Block textAlign="centered" py="3" mb="0">
        <Button
          color="ghost"
          aria-expanded={all}
          onClick={() => setAll(shown => !shown)}
        >
          {all ? 'Show the latest trades' : `See all ${trades.length} trades`}
        </Button>
      </Block>
    </>
  );
}

function Holders({ market, outcome }: { market: Market; outcome: number }) {
  const mine = useSummary()?.positions.filter(
    p => p.market === market && p.outcome === outcome
  );
  const rows: (Omit<Holder, 'who'> & { who?: number })[] = [
    ...holdersOf(market, outcome),
    ...(mine ?? []).map(({ side, shares }) => ({ side, shares })),
  ].sort((a, b) => b.shares - a.shares);
  const { name } = market.outcomes[outcome];
  return (
    <Block p="5" mb="0">
      <Paragraph textColor="grey" textSize="7" mb="2">
        {isGroup(market)
          ? `The most shares held of ${name}, Yes or No`
          : 'The most shares held, Yes or No'}
      </Paragraph>
      <Flex as="ol" role="list" flexDirection="column" gap="1.5">
        {rows.map(({ who, side, shares }) => (
          <li key={who ?? `you-${side}`}>
            <Flex alignItems="center" gap="1.5">
              {who === undefined ? (
                <Icon name="user" textColor="grey" />
              ) : (
                <PersonMark who={who} />
              )}
              <Strong flexGrow="1">
                {who === undefined ? 'You' : PEOPLE[who].name}
              </Strong>
              <SideTag side={side} />
              <Span>{count(shares)} shares</Span>
            </Flex>
          </li>
        ))}
      </Flex>
    </Block>
  );
}

const LONGEST = 280;

function Discussion({ market }: { market: Market }) {
  const account = useAccount();
  const session = useSession();
  const signIn = useSignIn();
  const { busy, error, run } = useChange();
  const [say, said] = useSay();
  const [text, setText] = useState('');
  const own = (account?.comments ?? []).filter(c => c.market === market.id);
  const comments = [
    ...own.reverse().map(({ text: words }, k) => ({
      key: `you${k}`,
      who: undefined,
      name: session?.user.name ?? 'You',
      text: words,
      when: 'you',
    })),
    ...market.comments.map(({ who, text: words, minutes }) => ({
      key: `${who}-${minutes}`,
      who,
      name: PEOPLE[who].name,
      text: words,
      when: ago(minutes),
    })),
  ];
  async function send(event: FormEvent) {
    event.preventDefault();
    if (await run(() => marketApi.comment(market.id, text))) {
      // What was typed while it went stays.
      setText(now => (now === text ? '' : now));
      say('Posted.');
    }
  }
  return (
    <Block p="5" mb="0">
      {said}
      {account ? (
        <form onSubmit={event => void send(event)}>
          <TextArea
            label="Say something"
            rows={2}
            maxLength={LONGEST}
            value={text}
            color={error ? 'danger' : undefined}
            message={
              error ? (
                <Span role="alert">{error}</Span>
              ) : (
                `Up to ${LONGEST} characters. Only you can see it here.`
              )
            }
            messageColor={error ? 'danger' : undefined}
            onChange={event => setText(event.target.value)}
          />
          <Button
            type="submit"
            size="small"
            isLoading={busy}
            disabled={!text.trim()}
            mb="4"
          >
            Post
          </Button>
        </form>
      ) : (
        <Paragraph mb="4">
          <Link as={RouterLink} to={signIn}>
            Sign in
          </Link>{' '}
          to say something.
        </Paragraph>
      )}
      {comments.length ? (
        <Flex as="ul" role="list" flexDirection="column" gap="2">
          {comments.map(({ key, who, name, text: words, when }) => (
            <li key={key}>
              <Flex gap="1.5">
                {who === undefined ? (
                  <Icon name="user" textColor="grey" />
                ) : (
                  <PersonMark who={who} />
                )}
                <Block mb="0">
                  <Strong>{name}</Strong>{' '}
                  <Span textColor="grey" textSize="7">
                    {when}
                  </Span>
                  <Paragraph>{words}</Paragraph>
                </Block>
              </Flex>
            </li>
          ))}
        </Flex>
      ) : (
        <Paragraph textColor="grey">Nobody has said anything yet.</Paragraph>
      )}
    </Block>
  );
}

export function Talk({ market, outcome }: { market: Market; outcome: number }) {
  const comments = useComments(market);
  return (
    <Box p="0" mb="5">
      <Tabs mb="0" defaultValue={market.result ? 2 : 0}>
        <Tabs.List>
          <Tabs.Tab index={0}>Activity</Tabs.Tab>
          <Tabs.Tab index={1}>Top holders</Tabs.Tab>
          <Tabs.Tab index={2}>
            Discussion
            <Span ml="1" textSize="7">
              {comments}
            </Span>
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Content>
          <Tabs.Content.Item index={0}>
            <Trades market={market} />
          </Tabs.Content.Item>
          <Tabs.Content.Item index={1}>
            <Holders market={market} outcome={outcome} />
          </Tabs.Content.Item>
          <Tabs.Content.Item index={2}>
            <Discussion market={market} />
          </Tabs.Content.Item>
        </Tabs.Content>
      </Tabs>
    </Box>
  );
}
