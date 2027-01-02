import { useState } from 'react';
import { Box, Button, Icon, Paragraph } from '@allxsmith/bestax-bulma';
import { shortAddress } from '../address.ts';
import { coins, money, worthOf } from '../format.ts';
import { usePurse } from '../purse.tsx';
import type { Move, Slip as Worked } from '../wallet/types.ts';
import { Slip, type SlipRow } from './Slip.tsx';
import type { Sending } from './useSend.ts';
import { useWork } from './useWork.ts';

/** What a payment will do, and the one button that makes it happen. */
export function SendSlip({
  sending,
  onSent,
  onBack,
  isTight = false,
}: {
  sending: Sending;
  onSent: (move: Move) => void;
  onBack: () => void;
  isTight?: boolean;
}) {
  const { networks, people, reload, wallet } = usePurse();
  const { running, problem: failure, run, clear } = useWork();
  const [tried, setTried] = useState<Worked>();
  const { checks, holding, isWaiting, orderKey, slip } = sending;
  // What went wrong with one payment isn't said of the next.
  const problem = tried === slip ? failure : undefined;

  if (!slip)
    return (
      <div className="slip is-blank">
        <Box>
          <Icon name="receipt" size="large" />
          <Paragraph role={sending.problem && 'alert'}>
            {sending.problem ??
              (orderKey
                ? 'Working it out'
                : 'Say who and how much, and the slip says here what will happen.')}
          </Paragraph>
          {sending.problem && (
            <Button size="small" onClick={sending.retry}>
              Try again
            </Button>
          )}
        </Box>
      </div>
    );

  const { order, fee, leaves, seconds } = slip;
  const person = people.find(({ address }) => address === order.to);
  const network = networks.find(({ id }) => id === order.network)?.name;
  const worth = worthOf(order.amount, holding);
  const isStopped = checks.some(({ stops }) => stops);
  const isRisky = !isStopped && checks.some(({ ok }) => !ok);
  const takes = seconds && `Arrives in about ${seconds} seconds`;

  const rows: SlipRow[] = [
    {
      label: 'You send',
      value: coins(order.amount, order.symbol),
      note: worth !== undefined && `Worth ${money(worth)} today`,
    },
    ...(isTight && !isRisky
      ? []
      : [
          {
            label: 'To',
            value: person?.name ?? 'Not in your addresses',
            note: `${shortAddress(order.to)}, on ${network}`,
          },
        ]),
    {
      label: 'It costs',
      value: coins(fee.amount, fee.symbol),
      note: isTight ? takes : `The network’s fee. ${takes ?? ''}`,
    },
    { label: 'You’ll have left', value: coins(leaves, order.symbol) },
  ];

  const go = (
    <Button
      key="go"
      color={isRisky ? undefined : 'primary'}
      isLoading={running === 'send'}
      disabled={isWaiting || isStopped}
      onClick={async () => {
        let move: Move | undefined;
        setTried(slip);
        const isDone = await run('send', async () => {
          move = await wallet.send(slip);
        });
        if (!isDone || !move) return;
        onSent(move);
        void reload();
      }}
    >
      {isRisky ? 'Send it anyway' : problem ? 'Try again' : 'Send it'}
    </Button>
  );
  const back = (
    <Button
      key="back"
      color={isRisky ? 'primary' : undefined}
      disabled={running === 'send'}
      onClick={() => {
        clear();
        onBack();
      }}
    >
      {isTight ? 'Back' : 'Go back'}
    </Button>
  );
  return (
    <Slip
      label="What will happen"
      rows={rows}
      checks={checks}
      problem={problem}
      isTight={isTight}
      isWaiting={isWaiting}
    >
      {/* When something looks wrong, the easy button is the one that stops. */}
      {isRisky ? [back, go] : [go, back]}
    </Slip>
  );
}
