import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Box,
  Button,
  Flex,
  Icon,
  Input,
  Link,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { focusIfLost } from '../blocks/lost-focus';
import { PaleNotice, PaleTag } from '../blocks/pale-tones';
import { useNow } from '../clock.ts';
import { useFaucet } from '../faucet.tsx';
import { fittings } from '../fittings';
import type { Claim } from '../fittings/types.ts';
import { ago, isAddress, secondsTaken, short, when } from '../format.ts';
import { COIN, DROP, NETWORK } from '../site.ts';
import { Bucket } from './Bucket.tsx';
import {
  hasClaimed,
  isShut,
  isSlow,
  noticeOf,
  type Notice,
} from './refusals.ts';
import { Riser } from './Riser.tsx';
import { Waterline, type Flow } from './Waterline.tsx';

function Step({
  number,
  title,
  icon,
  isOpen,
  isOff,
  flow,
  children,
}: {
  number: number;
  title: string;
  icon: string;
  isOpen: boolean;
  /** Not this step's turn yet. */
  isOff: boolean;
  flow: Flow;
  children: ReactNode;
}) {
  return (
    <div className="step-row">
      <Riser {...flow} step={number - 1} />
      <Box className={isOff ? 'step is-off' : 'step'}>
        <Flex alignItems="center" gap="1" mb="3">
          <Icon name={icon} className="step-icon" />
          <Title as="h2" mb="0" id={`step-${number}`} tabIndex={-1}>
            {number}. {title}
          </Title>
          <PaleTag color={isOpen ? 'success' : undefined} isRounded ml="auto">
            {isOpen && <Icon name="check" size="small" />}
            {isOpen ? <span>Open</span> : 'Shut'}
          </PaleTag>
        </Flex>
        {children}
      </Box>
    </div>
  );
}

const Quiet = ({ children }: { children: ReactNode }) => (
  <Paragraph className="is-quiet" textSize="7">
    {children}
  </Paragraph>
);

function AddressForm({ from }: { from?: string }) {
  const { send, busy } = useFaucet();
  const [address, setAddress] = useState(from ?? '');
  const [isChecked, setChecked] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const text = address.trim();
  const isGood = isAddress(text);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setChecked(true);
    if (isGood) void send(text);
    else inputRef.current?.focus();
  };
  return (
    <form onSubmit={submit} noValidate>
      <Input
        ref={inputRef}
        label="Where should it go?"
        className="is-address"
        value={address}
        placeholder="0x…"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        aria-invalid={isChecked && !isGood}
        color={isChecked && !isGood ? 'danger' : undefined}
        message={
          isGood
            ? 'Looks like an address'
            : isChecked
              ? 'An address is 0x and 40 more letters and numbers.'
              : 'Starts with 0x, 42 characters. Never a key or a recovery phrase.'
        }
        messageColor={isGood ? 'success' : isChecked ? 'danger' : undefined}
        onChange={event => setAddress(event.target.value)}
      />
      <Button
        type="submit"
        color="primary"
        isFullwidth
        isLoading={busy === 'payout'}
      >
        <span>
          Send me {DROP} {COIN}
        </span>
        <Icon name="arrow-right" />
      </Button>
    </form>
  );
}

/** How full the bucket is, and the words under it. */
function arrival(claim: Claim | null, now: Date) {
  if (!claim || claim.state === 'failed')
    return {
      fill: 0,
      title: `${DROP} ${COIN}`,
      text: 'Lands here, in under a minute',
    };
  if (claim.state === 'settled') {
    const seconds = secondsTaken(claim);
    return {
      fill: 0.9,
      title: 'It’s there',
      text: `${claim.amount} ${COIN}${seconds === null ? '' : `, in ${seconds} seconds`}`,
    };
  }
  if (isSlow(claim, now))
    return {
      fill: 0.2,
      title: 'Still on its way',
      text: `Sent ${ago(claim.askedAt, now)}`,
    };
  return claim.state === 'sending'
    ? { fill: 0.3, title: 'On its way', text: 'Sent, and waiting for a block' }
    : { fill: 0.6, title: 'Nearly there', text: 'In a block, and settling' };
}

function NoticeBox({
  notice,
  onRetry,
}: {
  notice: Notice;
  onRetry: () => void;
}) {
  const { tone, icon, title, text, act } = notice;
  return (
    <PaleNotice color={tone} className="well-notice">
      <Icon name={icon} size="medium" />
      <div className="well-notice-words">
        <Title as="h2" mb="0">
          {title}
        </Title>
        <Paragraph>{text}</Paragraph>
      </div>
      {act &&
        ('to' in act ? (
          <Button as={RouterLink} to={act.to}>
            {act.label}
          </Button>
        ) : (
          <Button onClick={onRetry}>{act.label}</Button>
        ))}
    </PaleNotice>
  );
}

/** The step a refusal is about. */
const STEP_OF = { signIn: 'step-1', humanCheck: 'step-2', payout: 'step-3' };

/** The claim: three valves to open, one to a step, and the bucket at the end. */
export function ClaimSteps() {
  const faucet = useFaucet();
  const { account, level, claim, isHuman, busy, refused, tries, say } = faucet;
  const now = useNow();
  const [way, setWay] = useState('');
  // A claim that arrived is let go of once the account may claim again.
  const freeAt = account?.nextClaimAt;
  const mayAgain = Boolean(
    claim && freeAt && freeAt > claim.askedAt && freeAt <= now
  );
  const inHand =
    claim &&
    claim.state !== 'failed' &&
    !(claim.state === 'settled' && mayAgain)
      ? claim
      : null;
  const shut = !inHand && level !== null && isShut(level);
  const claimed = !inHand && account !== null && hasClaimed(account, now);
  const isIn = account !== null && !shut;
  const open = inHand ? 3 : !isIn ? 0 : claimed || !isHuman ? 1 : 2;
  // What the notice and the bucket speak of: the claim in hand, or one that failed.
  const shown = inHand ?? (claim?.state === 'failed' ? claim : null);
  const end = arrival(shown, now);
  const flow: Flow = {
    open,
    isWet:
      inHand !== null ||
      (level !== null && level.left >= DROP && level.reservoir >= DROP),
    isPouring: inHand !== null && inHand.state !== 'settled',
  };
  const notice = noticeOf({ ...faucet, claim: shown }, now);
  const next = claimed && account?.nextClaimAt;

  // The next step takes the focus from the button that went with the last, and
  // what changed is said once.
  const shownRef = useRef(open);
  useEffect(() => {
    if (shownRef.current === open) return;
    const went = shownRef.current;
    shownRef.current = open;
    requestAnimationFrame(() =>
      focusIfLost(
        document.getElementById(open === 3 ? 'bucket' : `step-${open + 1}`)
      )
    );
    if (open <= went) return;
    if (open === 1 && !claimed) say('Signed in. The human check is next.');
    if (open === 2) say('The check passed. Your address is next.');
  }, [open, claimed, say]);

  const words = notice
    ? `${notice.title}. ${notice.text}`
    : shown
      ? `${end.title}. ${end.text}`
      : '';
  // Said when it's news, and not each time the minutes in it change.
  const told = notice?.title ?? (shown ? end.title : '');
  const spokenRef = useRef({ told: '', refused });
  useEffect(() => {
    const was = spokenRef.current;
    spokenRef.current = { told, refused };
    if (told && (told !== was.told || (refused && refused !== was.refused)))
      say(words);
  }, [told, refused, words, say]);

  // A refusal can take the button just pressed with it, as a check drawn anew
  // does. One from the first look was nobody's press.
  const hasLevel = level !== null;
  useEffect(() => {
    if (!refused || !hasLevel) return;
    requestAnimationFrame(() =>
      focusIfLost(document.getElementById(STEP_OF[refused.part]))
    );
  }, [refused, hasLevel]);

  const retry = () => {
    const part = refused?.part;
    faucet.retry();
    requestAnimationFrame(() =>
      document.getElementById(STEP_OF[part ?? 'payout'])?.focus()
    );
  };

  const { Check } = fittings.humanCheck;
  return (
    <div className="claim">
      <Waterline {...flow} />
      <div className="steps">
        <Step
          number={1}
          title="Sign in"
          icon="user"
          isOpen={open > 0}
          isOff={shut}
          flow={flow}
        >
          {isIn || inHand ? (
            <>
              <Paragraph className="is-strong">{account?.name}</Paragraph>
              {account?.note && <Quiet>{account.note}</Quiet>}
              <Button
                className="is-quiet-link is-last"
                color="ghost"
                size="small"
                onClick={() => void faucet.signOut()}
              >
                Sign out
              </Button>
            </>
          ) : shut ? (
            <Quiet>Opens again when claims do.</Quiet>
          ) : (
            <>
              <Quiet>So one person gets one claim a day.</Quiet>
              <div className="ways">
                {fittings.signIn.ways.map(({ id, label, icon }, i) => (
                  <Button
                    key={id}
                    color={i === 0 ? 'primary' : undefined}
                    isFullwidth
                    isLoading={id === way && busy === 'signIn'}
                    onClick={() => {
                      setWay(id);
                      void faucet.signIn(id);
                    }}
                  >
                    <Icon name={icon} />
                    <span>{label}</span>
                  </Button>
                ))}
              </div>
            </>
          )}
        </Step>
        <Step
          number={2}
          title="Human check"
          icon="shield-halved"
          isOpen={open > 1}
          isOff={open < 1 || claimed}
          flow={flow}
        >
          {open > 1 ? (
            <>
              <Paragraph className="is-strong">Passed</Paragraph>
              <Quiet>Good for this claim</Quiet>
            </>
          ) : claimed ? (
            <Quiet>Nothing to check until tomorrow.</Quiet>
          ) : open === 1 ? (
            <Check
              key={tries}
              onPass={faucet.pass}
              onRefuse={refusal => faucet.refuse('humanCheck', refusal)}
            />
          ) : (
            <Quiet>A few seconds, no pictures of traffic lights.</Quiet>
          )}
        </Step>
        <Step
          number={3}
          title="Your address"
          icon="plug"
          isOpen={open > 2}
          isOff={open < 2}
          flow={flow}
        >
          {inHand ? (
            <>
              <Paragraph className="is-strong is-mono">
                {short(inHand.to)}
              </Paragraph>
              <Quiet>On the {NETWORK}</Quiet>
            </>
          ) : open === 2 ? (
            <AddressForm key={tries} from={account?.address} />
          ) : (
            <Quiet>
              {next
                ? `Ready again at ${when(next, now)}.`
                : 'Starts with 0x, 42 characters. Never a key or a recovery phrase.'}
            </Quiet>
          )}
        </Step>
        <div className="arrival">
          <Bucket fill={end.fill} isPouring={flow.isPouring} />
          <div>
            <Title as="h2" mb="0" id="bucket" tabIndex={-1}>
              {end.title}
            </Title>
            <Quiet>{end.text}</Quiet>
            {flow.isPouring && (
              <div className="blocks" aria-hidden="true">
                {['sending', 'in-a-block', 'settled'].map((state, i) => (
                  <span
                    key={state}
                    className={
                      i <= (claim?.state === 'in-a-block' ? 1 : 0)
                        ? 'is-done'
                        : ''
                    }
                  />
                ))}
              </div>
            )}
            {claim?.state === 'settled' && (
              <Link as={RouterLink} to={`/claims/${claim.id}`}>
                {inHand ? 'See your claim' : 'See your last claim'}
              </Link>
            )}
          </div>
        </div>
      </div>
      {notice && <NoticeBox notice={notice} onRetry={retry} />}
    </div>
  );
}
