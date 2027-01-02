import type { ReactNode } from 'react';
import {
  Avatar,
  Dropdown,
  Flex,
  ListItem,
  Paragraph,
  Progress,
  Span,
  Strong,
  Tag,
  Title,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { shortAddress } from '../address.ts';
import { coins, money, worthOf } from '../format.ts';
import { usePurse } from '../purse.tsx';
import { reachWords } from '../reach.ts';
import { homeOf } from '../site.ts';
import { Clasp, CoinMark, SiteMark } from './marks.tsx';

const changeWords = (change: number | undefined) =>
  change === undefined
    ? ''
    : change === 0
      ? 'Steady'
      : `${change > 0 ? 'Up' : 'Down'} ${Math.abs(change)}% today`;

/**
 * The open purse: the site's left side, a phone's home page, and the
 * extension's window. The places its buttons lead are the caller's, since a
 * window has no pages to go to.
 */
export function Purse({
  send,
  receive,
  look,
  menu,
  titleAs = 'h2',
  isCompact = false,
}: {
  send: ReactNode;
  receive: ReactNode;
  /** The button beside a site's request. */
  look: ReactNode;
  /** More lines for the account's menu. */
  menu?: ReactNode;
  titleAs?: 'h1' | 'h2' | 'p';
  isCompact?: boolean;
}) {
  const {
    account,
    accounts,
    asks,
    grants,
    holdings,
    networks,
    pickAccount,
    reach,
  } = usePurse();
  const home = homeOf(account, networks);
  const address = home && account.addresses[home.id];
  const ask = asks[0];
  const keep = reach.total
    ? Math.round(100 * (1 - reach.within / reach.total))
    : 100;
  // One site can have a limit on each of several coins.
  const sites = new Set(grants.map(grant => grant.origin)).size;
  return (
    <div className={isCompact ? 'purse is-compact' : 'purse'}>
      <Clasp />
      <div className="leather">
        <Flex alignItems="center" justifyContent="space-between" gap="1">
          <Dropdown
            className="account"
            label={
              <>
                <Avatar name="Casey Miller" size={32} />
                <span className="account-name">
                  <span>{account.name}</span>
                  <Span className="is-mono">{shortAddress(address ?? '')}</Span>
                </span>
              </>
            }
          >
            {accounts.map(each => (
              <Dropdown.Item
                key={each.id}
                as="button"
                active={each.id === account.id}
                onClick={() => void pickAccount(each.id)}
              >
                {each.name}
              </Dropdown.Item>
            ))}
            {menu}
          </Dropdown>
          {home && (
            <Tag isRounded className="network">
              {home.name}
            </Tag>
          )}
        </Flex>
        <Title as={titleAs} className="purse-total">
          <Span>In your purse </Span>
          {money(reach.total)}
        </Title>
        <Progress
          value={keep}
          max={100}
          mb="2"
          aria-label="Your share"
          aria-valuetext={`${keep}% moves only when you say so${reach.unpriced.length ? `, not counting ${reach.unpriced.join(' and ')}` : ''}`}
        />
        <Paragraph textSize="7">
          {grants.length ? (
            <>
              <Strong>{reachWords(reach)}</Strong>{' '}
              {reach.unpriced.length ? 'are' : 'is'} in reach of{' '}
              {sites === 1 ? '1 site' : `${sites} sites`}
            </>
          ) : (
            'All of it moves only when you say so'
          )}
        </Paragraph>
        <div className="purse-actions">
          {send}
          {receive}
        </div>
      </div>
      {ask && (
        <Flex alignItems="center" gap="2" className="asking">
          <SiteMark origin={ask.grant.origin} name={ask.grant.site} size={32} />
          <Paragraph textSize="7">
            <Strong>{ask.grant.site}</Strong> is asking for something
          </Paragraph>
          {look}
        </Flex>
      )}
      <UnorderedList className="coins" aria-label="Your coins">
        {holdings.map(holding => {
          const worth = worthOf(holding.amount, holding);
          const isPractice = networks.some(
            ({ id, isPractice }) => id === holding.network && isPractice
          );
          return (
            <ListItem key={`${holding.network} ${holding.symbol}`}>
              <CoinMark symbol={holding.symbol} />
              <div>
                <Strong>{holding.coin}</Strong>
                <span>{coins(holding.amount, holding.symbol)}</span>
              </div>
              <div>
                <Strong>
                  {worth !== undefined
                    ? money(worth)
                    : isPractice
                      ? 'Worth nothing'
                      : 'No price'}
                </Strong>
                <span>
                  {isPractice ? 'For practice' : changeWords(holding.change)}
                </span>
              </div>
            </ListItem>
          );
        })}
      </UnorderedList>
    </div>
  );
}
