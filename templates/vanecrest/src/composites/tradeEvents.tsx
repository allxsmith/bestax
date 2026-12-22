// A trade as the activity feed's event.
import { Link as RouterLink } from 'react-router';
import { Link, Strong } from '@allxsmith/bestax-bulma';
import type { ActivityEvent } from '../blocks/activity-feed';
import { ago } from '../data/dates.ts';
import { outcomeName } from '../data/markets.ts';
import { PEOPLE } from '../data/people.ts';
import type { Trade } from '../data/trades.ts';
import { titleOf, count, play, price, sideName } from './format.ts';
import { InSide, marketPath } from './marks.tsx';

/** What was traded, "300 No" or "300 Gulls No" where there are several answers. */
const what = ({ market, outcome, side, shares }: Trade) =>
  [
    count(shares),
    outcomeName(market, market.outcomes[outcome].id),
    sideName(side),
  ]
    .filter(Boolean)
    .join(' ');

/** `withMarket` names the market under it, for a feed of all of them. */
export function tradeEvent(trade: Trade, withMarket = false): ActivityEvent {
  const { id, market, who, verb, side, amount, minutes } = trade;
  const { name } = PEOPLE[who];
  return {
    id,
    icon: 'right-left',
    color: side === 'yes' ? 'success' : 'danger',
    subject: name,
    title: (
      <>
        <Strong>{name}</Strong> {verb}{' '}
        <InSide side={side}>{what(trade)}</InSide> at {price(trade.price)}
      </>
    ),
    announce: `${name} ${verb} ${what(trade)} at ${price(trade.price)}`,
    detail: withMarket ? (
      <Link as={RouterLink} to={marketPath(market)}>
        {titleOf(market)}
      </Link>
    ) : undefined,
    value: play(amount * 100),
    time: ago(minutes),
  };
}
