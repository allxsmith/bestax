import { useEffect, useRef, useState } from 'react';
import { Link as RouterLink, useParams } from 'react-router';
import {
  Box,
  Column,
  Columns,
  Container,
  CopyButton,
  DescriptionList,
  Icon,
  Link,
  Timeline,
} from '@allxsmith/bestax-bulma';
import { useNow } from '../clock.ts';
import { Bucket } from '../composites/Bucket.tsx';
import { PageHead } from '../composites/PageHead.tsx';
import { PourBack } from '../composites/Words.tsx';
import { useFaucet } from '../faucet.tsx';
import { fittings } from '../fittings';
import type { Claim } from '../fittings/types.ts';
import {
  clock,
  clockSeconds,
  isMoving,
  longDay,
  secondsTaken,
  short,
  when,
} from '../format.ts';
import { COIN, NETWORK } from '../site.ts';
import { NotFound } from './NotFound.tsx';

const TITLES: Record<Claim['state'], string> = {
  sending: 'is on its way',
  'in-a-block': 'is nearly there',
  settled: 'arrived',
  failed: 'didn’t go through',
};

const titleOf = ({ amount, state }: Claim) =>
  `${amount} ${COIN} ${TITLES[state]}`;

/** How often a claim still on its way is read again. */
const POLL = 5000;

/** What happened to a claim so far, and what is still to come. */
function stepsOf(claim: Claim) {
  const { sentAt, inBlockAt, block, settledAt } = claim;
  const steps: {
    title: string;
    at?: Date;
    isDone: boolean;
    text: string;
  }[] = [
    {
      title: 'You asked',
      at: claim.askedAt,
      isDone: true,
      text: 'The address had the right shape and hadn’t been paid that day.',
    },
    {
      title: 'Sent',
      at: sentAt,
      isDone:
        claim.state === 'in-a-block' ||
        claim.state === 'settled' ||
        Boolean(claim.reference || sentAt),
      text: 'The faucet’s server signed it and handed it to the network.',
    },
    {
      title: 'In a block',
      at: inBlockAt,
      isDone:
        claim.state === 'in-a-block' ||
        claim.state === 'settled' ||
        Boolean(inBlockAt),
      text: block
        ? `Block ${block.toLocaleString('en-US')}`
        : 'The network takes a few at a time.',
    },
    {
      title: 'Settled',
      at: settledAt,
      isDone: claim.state === 'settled',
      text: 'More blocks on top, so it’s there to stay.',
    },
  ];
  // Nothing comes after a payout that failed.
  return claim.state === 'failed'
    ? [
        ...steps.filter(({ isDone }) => isDone),
        {
          title: 'Failed',
          at: settledAt,
          isDone: false,
          text: 'The network turned it down, so nothing left the tank.',
        },
      ]
    : steps;
}

export function OneClaim() {
  const { id = '' } = useParams();
  const { claim: mine, account, say } = useFaucet();
  const now = useNow();
  const [read, setRead] = useState<{
    id: string;
    claim: Claim | null | 'not-answering';
  } | null>(null);
  useEffect(() => {
    let isOver = false;
    let timer: ReturnType<typeof setTimeout>;
    const ask = async () => {
      const next = await fittings.payout
        .claim(id)
        .catch(() => 'not-answering' as const);
      if (isOver) return;
      const isDown = next === 'not-answering';
      // A miss says nothing new about a claim that has been read.
      setRead(old => (isDown && old?.id === id ? old : { id, claim: next }));
      if (isDown || isMoving(next)) timer = setTimeout(ask, POLL);
    };
    void ask();
    return () => {
      isOver = true;
      clearTimeout(timer);
    };
  }, [id]);

  // The claim in hand is followed already, so this page moves with it.
  const isMine = mine?.id.toLowerCase() === id.toLowerCase();
  const claim = isMine ? mine : read?.id === id ? read.claim : undefined;
  const told = claim && claim !== 'not-answering' ? titleOf(claim) : null;

  // The page moves without a reload, so each move is said.
  const toldRef = useRef({ id, told });
  useEffect(() => {
    const was = toldRef.current;
    toldRef.current = { id, told };
    if (told && was.told && was.id === id && was.told !== told) say(told);
  }, [id, told, say]);

  if (claim === undefined) return null;
  if (claim === 'not-answering')
    return (
      <NotFound title="We can’t reach that claim">
        That’s on our side. This page asks again every few seconds.
      </NotFound>
    );
  if (!claim)
    return (
      <NotFound title="No claim by that number">
        Check the number, or find it by the address it went to.
      </NotFound>
    );

  const seconds = secondsTaken(claim);
  const steps = stepsOf(claim);
  const done = steps.filter(({ isDone }) => isDone).length;
  const fill = { sending: 0.3, 'in-a-block': 0.6, settled: 0.9, failed: 0 };
  return (
    <Container className="well">
      <Link as={RouterLink} to="/claims" className="back">
        <Icon name="arrow-left" size="small" />
        <span>Every claim</span>
      </Link>
      <PageHead title={titleOf(claim)}>
        Claim {claim.id}, on {longDay(claim.askedAt)} at {clock(claim.askedAt)}{' '}
        UTC.{seconds !== null && ` It took ${seconds} seconds.`}
      </PageHead>
      <Columns isDesktop className="pair">
        <Column sizeDesktop={8}>
          <Box className="board">
            <Timeline color="info" titleAs="h2" active={done} className="story">
              {steps.map(({ title, at, isDone, text }) => (
                <Timeline.Item
                  key={title}
                  icon={
                    isDone
                      ? 'check'
                      : claim.state === 'failed'
                        ? 'xmark'
                        : 'ellipsis'
                  }
                  title={title}
                  time={at && `${clockSeconds(at)} UTC`}
                  dateTime={at?.toISOString()}
                >
                  {text}
                </Timeline.Item>
              ))}
            </Timeline>
          </Box>
        </Column>
        <Column sizeDesktop={4}>
          <Box className="board receipt">
            <Bucket fill={fill[claim.state]} />
            <DescriptionList
              hasDividers
              orientation="horizontal"
              orientationMobile="horizontal"
            >
              <DescriptionList.Item
                label="To"
                value={<span className="is-mono">{short(claim.to)}</span>}
              />
              <DescriptionList.Item
                label="Amount"
                value={`${claim.amount} ${COIN}`}
              />
              <DescriptionList.Item
                label="Reference"
                value={
                  claim.reference ? (
                    <span className="is-mono">{short(claim.reference)}</span>
                  ) : claim.state === 'sending' && !claim.sentAt ? (
                    'Once it’s sent'
                  ) : (
                    'None was given'
                  )
                }
              />
              <DescriptionList.Item label="Network" value={NETWORK} />
              {isMine && account?.nextClaimAt && (
                <DescriptionList.Item
                  label="Your next claim"
                  value={`From ${when(account.nextClaimAt, now)}`}
                />
              )}
            </DescriptionList>
            {claim.reference && (
              <CopyButton
                value={claim.reference}
                labels={{ copy: 'Copy the reference' }}
                isFullwidth
              />
            )}
          </Box>
        </Column>
      </Columns>
      <div className="part is-near">
        <PourBack />
      </div>
    </Container>
  );
}
