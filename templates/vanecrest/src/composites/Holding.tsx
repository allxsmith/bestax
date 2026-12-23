// What the signed-in person has in a market: a position while it trades, and
// what it paid once it is over.
import { useId } from 'react';
import { useNavigate } from 'react-router';
import {
  Block,
  Button,
  Flex,
  Icon,
  Paragraph,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { marketApi } from '../api.ts';
import { useAccount, useSummary } from '../account.ts';
import { StatusTag, useChange } from '../blocks/fintech-kit';
import { SectionBox } from '../blocks/section-box';
import type { Position } from '../data/account.ts';
import { outcomeName, type Market } from '../data/markets.ts';
import { count, percent, play, price } from './format.ts';
import { Fact, Gain, SideTag } from './marks.tsx';
import { useNextFocus } from './useNextFocus.ts';
import { useSay } from './useSay.tsx';

/** A position's Yes or No, which answer it is on, and how much of it. */
const Held = ({ position }: { position: Position }) => {
  const { market, outcome, side, shares, cost } = position;
  const name = outcomeName(market, market.outcomes[outcome].id);
  return (
    <Flex alignItems="center" gap="1" flexWrap="wrap" mb="3">
      <SideTag side={side} />
      {name && <Span>{name}</Span>}
      <Strong>{count(shares)} shares</Strong>
      <Span textColor="grey">at {price(cost / shares)}</Span>
    </Flex>
  );
};

export function PositionCard({
  market,
  filled,
  onSell,
}: {
  market: Market;
  /** The key of the position an order has just filled. */
  filled?: string;
  onSell: (position: Position) => void;
}) {
  const positions = useSummary()?.positions.filter(p => p.market === market);
  if (!positions?.length) return null;
  return (
    <SectionBox
      icon="wallet"
      title="Your position"
      mb="4"
      actions={
        positions.some(({ key }) => key === filled) && (
          <StatusTag color="success" icon="check">
            Just filled
          </StatusTag>
        )
      }
    >
      {positions.map(position => (
        <Block key={position.key} mb="4">
          <Held position={position} />
          <Flex justifyContent="space-between" gap="1.5" mb="3">
            <Fact label="Value">{play(position.value)}</Fact>
            <Fact label="Return">
              <Gain value={position.gain}>{play(position.gain, true)}</Gain>
            </Fact>
            <Fact label="If it's right">
              {play(Math.round(position.shares * 100))}
            </Fact>
          </Flex>
          <Button size="small" isFullwidth onClick={() => onSell(position)}>
            Sell
          </Button>
        </Block>
      ))}
    </SectionBox>
  );
}

/** Beside a market that is over: what the person had on it, and the claim. */
export function ResultCard({ market }: { market: Market }) {
  const account = useAccount();
  const settled = useSummary()?.settled.filter(p => p.market === market) ?? [];
  const claimed = account?.entries.filter(
    ({ kind, market: id }) => kind === 'claim' && id === market.id
  );
  const { busy, error, run } = useChange();
  const [say, said] = useSay();
  const navigate = useNavigate();
  const pays = settled.reduce((sum, { value }) => sum + value, 0);
  const gain = settled.reduce((sum, position) => sum + position.gain, 0);
  const cost = pays - gain;
  const claimedId = useId();
  const focusNext = useNextFocus();
  const claim = async () => {
    let cents = 0;
    focusNext(() => document.getElementById(claimedId));
    const done = await run(async () => {
      ({ cents } = await marketApi.claim(market.id));
    });
    // Another tab may have claimed it first.
    if (done)
      say(
        cents || !pays
          ? `Claimed ${play(cents)}. It went back to your play balance.`
          : 'That was claimed already.'
      );
  };

  return (
    <SectionBox icon="trophy" title="Your result" mb="4">
      {said}
      {settled.length ? (
        <>
          {settled.map(position => (
            <Held key={position.key} position={position} />
          ))}
          <Title as="p" textSize="3" mb="1">
            {play(pays)}
          </Title>
          <Paragraph mb="4">
            <Gain value={gain}>{play(gain, true)}</Gain>{' '}
            <Span textColor="grey">({percent(gain / cost)})</Span>
          </Paragraph>
          <Button
            color="primary"
            size="medium"
            isFullwidth
            isLoading={busy}
            onClick={() => void claim()}
          >
            <Icon name="coins" />
            <Span>{pays ? `Claim ${play(pays)}` : 'Clear it'}</Span>
          </Button>
        </>
      ) : claimed?.length ? (
        <Paragraph id={claimedId} tabIndex={-1} mb="3">
          Claimed.{' '}
          <Strong>
            {play(claimed.reduce((sum, { cents }) => sum + cents, 0))}
          </Strong>{' '}
          went back to your play balance.
        </Paragraph>
      ) : (
        <>
          <Paragraph mb="3">You had nothing on this one.</Paragraph>
          <Button isFullwidth onClick={() => void navigate('/')}>
            Browse open markets
          </Button>
        </>
      )}
      {error && (
        <Paragraph
          role="alert"
          textColor="danger"
          colorShade="on-scheme"
          mt="3"
        >
          {error}
        </Paragraph>
      )}
      <Paragraph textSize="7" textColor="grey" mt="3">
        <Icon name="flask" size="small" /> Demo, no real money. Winnings go back
        to your play balance.
      </Paragraph>
    </SectionBox>
  );
}
