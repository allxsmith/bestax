import { useState } from 'react';
import {
  Button,
  IconButton,
  Paragraph,
  SegmentedControl,
  Title,
} from '@allxsmith/bestax-bulma';
import { isZero } from '../amount.ts';
import { coins, dayOf, money, monthOf, worthOf } from '../format.ts';
import { usePurse } from '../purse.tsx';
import { LIMIT_DAYS, offeredLimit } from '../site.ts';
import type { Answer, Ask } from '../wallet/types.ts';
import { SiteMark } from './marks.tsx';
import { Slip, type SlipRow } from './Slip.tsx';
import { useWork } from './useWork.ts';

type Choice = 'once' | 'limit' | 'none';
const CHOICES: [Choice, string][] = [
  ['once', 'Only once'],
  ['limit', 'Up to a limit'],
  ['none', 'No limit'],
];
const WEEK =
  LIMIT_DAYS === 7 ? 'A week from now' : `${LIMIT_DAYS} days from now`;

/** What a site asks to be allowed, and how much of it you allow. */
export function AskSlip({
  ask,
  onAnswered,
  onBack,
  titleAs = 'h1',
  isTight = false,
}: {
  ask: Ask;
  /** Gets the words for what was decided, once the wallet has done it. */
  onAnswered: (words: string) => void;
  /** Leaves it undecided. */
  onBack?: () => void;
  titleAs?: 'h1' | 'p';
  isTight?: boolean;
}) {
  const { holdings, reload, wallet } = usePurse();
  const { running, problem, run } = useWork();
  const [choice, setChoice] = useState<Choice>('limit');
  const { site, origin, symbol, network, limit } = ask.grant;
  const holding = holdings.find(
    each => each.symbol === symbol && each.network === network
  );
  const coin = holding?.coin ?? symbol;
  const has = holding?.amount ?? '0';
  const offer = holding && offeredLimit(holding, limit);
  const offered = offer?.limit ?? '0';
  const hasNone = isZero(offered);
  const wantsAll = limit === 'none';
  const worth = (amount: string) => {
    const value = worthOf(amount, holding);
    return value === undefined ? '' : `Worth ${money(value)} today`;
  };

  const rows: Record<Choice, SlipRow[]> = {
    once: [
      {
        label: `${site} wants to`,
        value: `Take ${coin} one time`,
        note: 'It has to ask again after that',
      },
      { label: 'Exactly', value: coins(offered, symbol), note: worth(offered) },
      { label: 'When', value: 'Right away', note: 'As soon as you allow it' },
    ],
    limit: [
      {
        label: `${site} wants to`,
        value: `Take ${coin} when it likes`,
        note: ask.why,
      },
      {
        label: 'At most',
        value: coins(offered, symbol),
        note: [
          worth(offered),
          wantsAll
            ? 'It asked for no limit'
            : `It asked for ${coins(limit, symbol)}`,
        ]
          .filter(Boolean)
          .join('. '),
      },
      { label: 'Until', value: offer && dayOf(offer.until), note: WEEK },
    ],
    none: [
      {
        label: `${site} wants to`,
        value: `Take ${coin} when it likes`,
        note: ask.why,
      },
      {
        label: 'At most',
        value: `All of it, ${coins(has, symbol)}`,
        note: [worth(has), 'and any more you get'].filter(Boolean).join(', '),
      },
      { label: 'Until', value: 'You cut it off', note: 'It never runs out' },
    ],
  };
  const isRisky = choice === 'none';
  const checks = [
    ask.known
      ? {
          ok: true,
          words: `You’ve used this site since ${monthOf(ask.known)}.`,
        }
      : { ok: false, words: 'You haven’t used this site before.' },
    ...(hasNone
      ? [{ ok: false, words: `You have no ${coin} for it to take.` }]
      : []),
    ...(isRisky
      ? [
          {
            ok: false,
            words: `It could take every ${coin} you have, now or later.`,
          },
        ]
      : wantsAll && choice === 'limit'
        ? [
            {
              ok: false,
              words: 'It asked for all you have. We set a limit instead.',
            },
          ]
        : []),
  ];

  const say = async (answer: Answer, words: string) => {
    const isDone = await run(answer.say, async () => {
      await wallet.answer(ask.id, answer);
    });
    if (!isDone) return;
    // Before the reading, which no longer has the request in it.
    onAnswered(words);
    void reload();
  };
  const allow = {
    once: () =>
      say(
        { say: 'once', amount: offered },
        `${site} took ${coins(offered, symbol)}, once`
      ),
    limit: () =>
      say(
        { say: 'limited', limit: offered, until: offer?.until },
        `${site} can take up to ${coins(offered, symbol)}`
      ),
    none: () =>
      say(
        { say: 'limited', limit: 'none' },
        `${site} can take all your ${coin}`
      ),
  }[choice];
  const isBusy = Boolean(running);

  return (
    <div className={isTight ? 'ask is-tight' : 'ask'}>
      <div className="ask-head">
        {onBack && (
          <IconButton
            icon="arrow-left"
            color="ghost"
            size="small"
            aria-label="Back"
            onClick={onBack}
          />
        )}
        <SiteMark origin={origin} name={site} size={isTight ? 36 : 48} />
        <div>
          <Title as={titleAs}>{site} is asking</Title>
          <Paragraph className="is-mono">{origin}</Paragraph>
        </div>
      </div>
      <SegmentedControl
        className="tray"
        aria-label="How much you allow"
        value={choice}
        onChange={value => setChoice(value as Choice)}
      >
        {/* Nobody is offered more than the site asked for. */}
        {CHOICES.filter(([value]) => wantsAll || value !== 'none').map(
          ([value, label]) => (
            <SegmentedControl.Segment key={value} value={value}>
              {label}
            </SegmentedControl.Segment>
          )
        )}
      </SegmentedControl>
      <Slip
        label="What you’d allow"
        rows={rows[choice]}
        checks={checks}
        problem={problem}
        isTight={isTight}
      >
        {isRisky ? (
          <>
            <Button color="primary" onClick={() => setChoice('limit')}>
              Set a limit instead
            </Button>
            <Button
              isLoading={running === 'limited'}
              disabled={isBusy}
              onClick={allow}
            >
              Allow it all
            </Button>
          </>
        ) : (
          <>
            <Button
              color="primary"
              isLoading={isBusy && running !== 'refuse'}
              disabled={isBusy || hasNone}
              onClick={allow}
            >
              {choice === 'once' ? 'Allow it once' : 'Allow this'}
            </Button>
            <Button
              isLoading={running === 'refuse'}
              disabled={isBusy}
              onClick={() => say({ say: 'refuse' }, `You refused ${site}`)}
            >
              Refuse
            </Button>
          </>
        )}
      </Slip>
    </div>
  );
}
