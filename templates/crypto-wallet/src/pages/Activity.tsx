import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  Box,
  Button,
  Flex,
  Icon,
  Input,
  ListItem,
  Loader,
  Notification,
  Paragraph,
  SegmentedControl,
  Strong,
  Title,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { shortAddress } from '../address.ts';
import { PaleTag } from '../blocks/pale-tones';
import { Arrow } from '../composites/Arrow.tsx';
import { PageHead } from '../composites/PageHead.tsx';
import { coins, dayWords, timeOf } from '../format.ts';
import { usePurse } from '../purse.tsx';
import type { Move, MoveSearch } from '../wallet/types.ts';

/** How many show at first, and how many more a press brings. */
const PAGE = 6;

const WHO: [value: string, label: string][] = [
  ['', 'Everything'],
  ['you', 'You'],
  ['site', 'Sites'],
  ['other', 'Came in'],
];

const noteOf = (move: Move) =>
  move.note ??
  (move.by === 'site'
    ? `Took ${coins(move.amount, move.symbol)} from its limit`
    : move.by === 'you'
      ? 'You sent it'
      : 'Paid to you');

function Line({ move, who }: { move: Move; who: string }) {
  const isIn = move.way === 'in';
  return (
    <ListItem className="move">
      <span
        className={`roundel ${isIn ? 'is-in' : move.by === 'site' ? 'is-site' : 'is-out'}`}
      >
        {!isIn && move.by === 'site' ? (
          <Icon name="globe" />
        ) : (
          <Arrow way={move.way} />
        )}
      </span>
      <div>
        <Strong>{who}</Strong>
        <div>{noteOf(move)}</div>
      </div>
      <div className="move-amount">
        <div>
          {/* A minus is a mark some voices skip. */}
          <span className="is-sr-only">{isIn ? 'In' : 'Out'}</span>
          <span aria-hidden>{isIn ? '+' : '−'}</span>
          {coins(move.amount, move.symbol)}
        </div>
        <div>
          {move.state === 'settled' ? (
            timeOf(move.at)
          ) : (
            <PaleTag color={move.state === 'failed' ? 'danger' : 'warning'}>
              {move.state === 'failed' ? 'Didn’t go' : 'On its way'}
            </PaleTag>
          )}
        </div>
      </div>
    </ListItem>
  );
}

export function Activity() {
  const { account, people, reach, wallet } = usePurse();
  const [params, setParams] = useSearchParams();
  const find = params.get('find') ?? '';
  const by = params.get('by') ?? '';
  const [count, setCount] = useState(PAGE);
  const [read, setRead] = useState<{
    account: string;
    moves: Move[];
    total: number;
  }>();
  // Another account's payments aren't this one's.
  const found = read?.account === account.id ? read : undefined;
  const [hasFailed, setHasFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const words = find.trim().toLowerCase();
  // Names are this site's own, so a name is looked for by its address.
  const wanted = words
    ? [
        words,
        ...people
          .filter(({ name }) => name.toLowerCase().includes(words))
          .map(({ address }) => address),
      ].join('\n')
    : '';
  useEffect(() => {
    let isOld = false;
    const search: MoveSearch = {
      by: (by || undefined) as MoveSearch['by'],
      find: wanted ? wanted.split('\n') : undefined,
      from: 0,
      count,
    };
    wallet.moves(account.id, search).then(
      next => {
        if (isOld) return;
        setRead({ ...next, account: account.id });
        setHasFailed(false);
      },
      () => !isOld && setHasFailed(true)
    );
    return () => {
      isOld = true;
    };
  }, [account.id, by, count, reach, tries, wallet, wanted]);

  const set = (name: string, value: string) => {
    setCount(PAGE);
    setParams(
      before => {
        if (value) before.set(name, value);
        else before.delete(name);
        return before;
      },
      // At once, so the caret stays where the person typing put it.
      { replace: true, flushSync: true, preventScrollReset: true }
    );
  };
  const days = [...new Set(found?.moves.map(({ at }) => dayWords(at)))];

  return (
    <>
      <PageHead title="Activity">
        What a site took is marked, so you can tell it from what you sent
        yourself.
      </PageHead>
      <div className="finder">
        <Input
          type="search"
          aria-label="Find a name, a coin or an address"
          placeholder="Find a name, a coin or an address"
          iconLeftName="magnifying-glass"
          value={find}
          onChange={event => set('find', event.target.value)}
        />
        <SegmentedControl
          className="tray"
          aria-label="Who moved it"
          value={by}
          onChange={value => set('by', value)}
        >
          {WHO.map(([value, label]) => (
            <SegmentedControl.Segment key={value} value={value}>
              {label}
            </SegmentedControl.Segment>
          ))}
        </SegmentedControl>
      </div>
      <p role="status" className="is-sr-only">
        {found && (words || by) ? `${found.total} found` : ''}
      </p>
      {hasFailed && (
        <Notification color="danger" role="alert">
          <Flex alignItems="center" justifyContent="space-between" gap="2">
            The wallet isn’t answering.
            <Button size="small" onClick={() => setTries(tries + 1)}>
              Try again
            </Button>
          </Flex>
        </Notification>
      )}
      <div ref={listRef} tabIndex={-1} className="days">
        {!found ? (
          !hasFailed && (
            <Flex justifyContent="center" p="6">
              <Loader aria-label="Reading your activity" />
            </Flex>
          )
        ) : found.total === 0 ? (
          <Box textAlign="centered" p="6">
            <Title as="h2">Nothing here</Title>
            <Paragraph mb="4">
              {words || by
                ? 'No payment fits that.'
                : 'What you send and get shows here.'}
            </Paragraph>
            {(words || by) && (
              <Button
                onClick={() => {
                  setParams({}, { replace: true, preventScrollReset: true });
                  listRef.current?.focus();
                }}
              >
                Show everything
              </Button>
            )}
          </Box>
        ) : (
          <>
            {days.map(day => (
              <section key={day}>
                <Title as="h2">{day}</Title>
                <Box p="0">
                  <UnorderedList>
                    {found.moves
                      .filter(({ at }) => dayWords(at) === day)
                      .map(move => (
                        <Line
                          key={move.id}
                          move={move}
                          who={
                            people.find(({ address }) => address === move.with)
                              ?.name ?? shortAddress(move.with)
                          }
                        />
                      ))}
                  </UnorderedList>
                </Box>
              </section>
            ))}
            {found.total > found.moves.length ? (
              <Button onClick={() => setCount(count + PAGE)}>
                Show older ones
              </Button>
            ) : (
              <Paragraph className="is-quiet">That’s all of it.</Paragraph>
            )}
          </>
        )}
      </div>
    </>
  );
}
