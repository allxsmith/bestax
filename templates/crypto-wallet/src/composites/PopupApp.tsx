import { useState } from 'react';
import {
  Box,
  Button,
  Dropdown,
  Icon,
  IconButton,
  Loader,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { shortAddress } from '../address.ts';
import { PaleNotice } from '../blocks/pale-tones';
import { coins } from '../format.ts';
import { useDoor, usePurse } from '../purse.tsx';
import type { Move } from '../wallet/types.ts';
import { Address } from './Address.tsx';
import { Arrow } from './Arrow.tsx';
import { AskSlip } from './AskSlip.tsx';
import { CoinMark } from './marks.tsx';
import { Purse } from './Purse.tsx';
import { SendFields } from './SendFields.tsx';
import { SendSlip } from './SendSlip.tsx';
import { Sent } from './Sent.tsx';
import { ShutPurse } from './ShutPurse.tsx';
import { useAsk } from './useAsk.ts';
import { useSend } from './useSend.ts';
import { useWork } from './useWork.ts';

type Place = 'purse' | 'send' | 'receive' | 'ask';
/** A paragraph where the window is shown on a page with a title of its own. */
type TitleAs = 'h1' | 'p';

const Head = ({
  title,
  titleAs,
  onBack,
}: {
  title: string;
  titleAs: TitleAs;
  onBack: () => void;
}) => (
  <div className="popup-head">
    <IconButton
      icon="arrow-left"
      color="ghost"
      size="small"
      aria-label="Back"
      onClick={onBack}
    />
    <Title as={titleAs}>{title}</Title>
  </div>
);

function PopupSend({
  titleAs,
  onBack,
}: {
  titleAs: TitleAs;
  onBack: () => void;
}) {
  const { people } = usePurse();
  const sending = useSend();
  // The order "Check it" was pressed for. Another one goes back to the fields.
  const [checking, setChecking] = useState<string>();
  const [sent, setSent] = useState<Move>();
  const { holding, isWaiting, orderKey, problem, slip } = sending;
  const isAsked = Boolean(orderKey) && checking === orderKey;
  const [hasSlip, setHasSlip] = useState(false);
  const isReady = isAsked && Boolean(slip) && (hasSlip || !isWaiting);
  if (isReady !== hasSlip) setHasSlip(isReady);

  if (sent)
    return (
      <Sent move={sent} titleAs={titleAs}>
        <Button color="primary" onClick={onBack}>
          Back to the purse
        </Button>
      </Sent>
    );
  if (!isReady || !slip)
    return (
      <>
        <Head title="Send" titleAs={titleAs} onBack={onBack} />
        <SendFields
          sending={sending}
          onDone={() => {
            setChecking(orderKey);
            if (problem) sending.retry();
          }}
        >
          {isAsked && problem && (
            <Paragraph role="alert" className="slip-problem">
              {problem}
            </Paragraph>
          )}
          <Button
            type="submit"
            color="primary"
            isFullwidth
            isLoading={isAsked && !problem}
          >
            {isAsked && problem ? 'Try again' : 'Check it'}
          </Button>
        </SendFields>
      </>
    );
  const change = () => setChecking(undefined);
  const { amount, symbol, to } = slip.order;
  return (
    <>
      <Head title="Send" titleAs={titleAs} onBack={change} />
      <Box className="popup-order">
        <CoinMark symbol={holding?.symbol ?? symbol} size={32} />
        <div>
          <strong>{coins(amount, symbol)}</strong>
          <div>
            to{' '}
            {people.find(({ address }) => address === to)?.name ??
              shortAddress(to)}
          </div>
        </div>
        <Button color="ghost" size="small" onClick={change}>
          Change
        </Button>
      </Box>
      <SendSlip sending={sending} onSent={setSent} onBack={change} isTight />
    </>
  );
}

function PopupAsk({
  titleAs,
  onBack,
}: {
  titleAs: TitleAs;
  onBack: () => void;
}) {
  const { ask, isReading, setAnswered, words } = useAsk();
  if (ask)
    return (
      <AskSlip
        key={ask.id}
        ask={ask}
        onAnswered={setAnswered}
        onBack={onBack}
        titleAs={titleAs}
        isTight
      />
    );
  return (
    <div className="sent" role="status">
      <span className="roundel is-settled">
        <Icon name="check" />
      </span>
      <Title as={titleAs}>{words}</Title>
      <Button
        color="primary"
        autoFocus
        isLoading={isReading}
        onClick={() => !isReading && onBack()}
      >
        Back to the purse
      </Button>
    </div>
  );
}

/** The extension's window: the same purse, with a place for each thing it does. */
export function PopupApp({
  start = 'purse',
  titleAs = 'h1',
}: {
  start?: Place;
  titleAs?: TitleAs;
}) {
  const { contents, isOpen, isStale, reload, wallet } = useDoor();
  const [place, setPlace] = useState<Place>(start);
  const { problem, run } = useWork();
  const home = () => setPlace('purse');

  if (isOpen === false)
    return (
      <div className="popup is-shut">
        <ShutPurse titleAs={titleAs}>
          This is a demo. There’s no password to type.
        </ShutPurse>
      </div>
    );
  if (!contents)
    return (
      <div className="popup is-shut">
        {isStale ? (
          <>
            <Paragraph mb="4">The wallet isn’t answering.</Paragraph>
            <Button onClick={() => void reload()}>Try again</Button>
          </>
        ) : (
          <Loader aria-label="Opening the purse" />
        )}
      </div>
    );

  return (
    <div className="popup">
      {(isStale || problem) && (
        <PaleNotice color="danger" role="alert" className="stale">
          {isStale ? (
            <>
              <span>The wallet isn’t answering.</span>
              <Button size="small" onClick={() => void reload()}>
                Try again
              </Button>
            </>
          ) : (
            <span>Your purse is still open. {problem}</span>
          )}
        </PaleNotice>
      )}
      {place === 'send' ? (
        <PopupSend titleAs={titleAs} onBack={home} />
      ) : place === 'receive' ? (
        <>
          <Head title="Receive" titleAs={titleAs} onBack={home} />
          <Address isTight />
        </>
      ) : place === 'ask' ? (
        <PopupAsk titleAs={titleAs} onBack={home} />
      ) : (
        <Purse
          isCompact
          titleAs={titleAs}
          send={
            <Button onClick={() => setPlace('send')}>
              <Arrow way="out" />
              <span>Send</span>
            </Button>
          }
          receive={
            <Button isOutlined onClick={() => setPlace('receive')}>
              <Arrow way="in" />
              <span>Receive</span>
            </Button>
          }
          look={
            <Button
              size="small"
              color="primary"
              onClick={() => setPlace('ask')}
            >
              Look
            </Button>
          }
          menu={
            <>
              <Dropdown.Divider />
              <Dropdown.Item
                as="button"
                onClick={() =>
                  void run('lock', async () => {
                    await wallet.lock();
                    await reload();
                  })
                }
              >
                Lock
              </Dropdown.Item>
            </>
          }
        />
      )}
    </div>
  );
}
