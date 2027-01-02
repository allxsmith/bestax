import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon, Paragraph, Title } from '@allxsmith/bestax-bulma';
import { coins } from '../format.ts';
import { usePurse } from '../purse.tsx';
import type { Move } from '../wallet/types.ts';
import { shortAddress } from '../address.ts';

const WORDS = {
  sending: 'It’s on its way',
  settled: 'It’s there',
  failed: 'It didn’t go through',
};

/** A payment that was sent, followed until it arrives. */
export function Sent({
  move,
  children,
  titleAs = 'h1',
}: {
  move: Move;
  children: ReactNode;
  titleAs?: 'h1' | 'p';
}) {
  const { account, people, reach, wallet } = usePurse();
  const [latest, setLatest] = useState(move);
  const headRef = useRef<HTMLDivElement>(null);

  useEffect(() => headRef.current?.focus(), []);
  // Each reading of the purse can have news of it.
  useEffect(() => {
    let isOld = false;
    wallet.moves(account.id, { from: 0, count: 20 }).then(
      ({ moves }) => {
        const found = moves.find(({ id }) => id === move.id);
        if (found && !isOld) setLatest(found);
      },
      // The next reading asks again.
      () => undefined
    );
    return () => {
      isOld = true;
    };
  }, [account.id, move.id, reach, wallet]);

  const who =
    people.find(({ address }) => address === move.with)?.name ??
    shortAddress(move.with);
  return (
    <div className="sent">
      <span className={`roundel is-${latest.state}`}>
        <Icon
          name={
            { sending: 'paper-plane', settled: 'check', failed: 'xmark' }[
              latest.state
            ]
          }
        />
      </span>
      <div ref={headRef} tabIndex={-1} role="status">
        <Title as={titleAs}>{WORDS[latest.state]}</Title>
        <Paragraph>
          {coins(latest.amount, latest.symbol)} to {who}
        </Paragraph>
      </div>
      <div className="sent-actions">{children}</div>
    </div>
  );
}
