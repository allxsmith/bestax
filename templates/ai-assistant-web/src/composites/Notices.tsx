import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  Box,
  Button,
  Buttons,
  Flex,
  Icon,
  Paragraph,
  Progress,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { hasSeat, usePaid } from '../account/plans.ts';
import { useSession } from '../blocks/auth-kit';
import { MODELS, REFILLS_AT, modelById } from '../chat/seed.ts';
import { useChats } from '../chat/store.tsx';

/**
 * The plan's message cap, where the composer was: which model is used up,
 * when it refills, and the two ways on, another model now or a bigger plan.
 */
export function CapNotice({
  modelId,
  onSwitch,
}: {
  modelId: string;
  /** Picks the model the notice offers, one with messages left. */
  onSwitch: (modelId: string) => void;
}) {
  const store = useChats();
  const model = modelById(modelId);
  const { plan } = usePaid();
  const session = useSession();
  // Someone whose team pays has no bigger plan to choose.
  const canUpgrade = plan !== 'pro' && !hasSeat(session);
  const cap = store.capOf(modelId);
  // Current first, then whichever other model still has messages.
  const other = [modelById('current'), ...MODELS].find(
    option => option.id !== modelId && !store.capped(option.id)
  );
  return (
    <Box
      hasShadow={false}
      bgColor="warning"
      backgroundColorShade="soft"
      p="4"
      mb="0"
      role="status"
    >
      <Flex gap="3" alignItems="flex-start">
        <Icon
          name="hourglass-half"
          textColor="warning"
          colorShade="on-scheme"
          mt="1"
        />
        <Flex flexDirection="column" flexGrow="1" style={{ minWidth: 0 }}>
          <Strong>
            {cap > 0
              ? `You’ve used your ${cap} ${model.name} messages`
              : `${model.name} comes with ${model.plan}`}
          </Strong>
          <Paragraph textSize="7" mt="1" mb="2">
            {cap > 0 && `They refill at ${REFILLS_AT}. `}
            {other && `Carry on with ${other.name} now`}
            {!canUpgrade
              ? other && '.'
              : `${other ? ', or get' : 'Get'} ${
                  plan === 'plus' ? '5× more on Pro' : 'more on Plus'
                }.`}
          </Paragraph>
          {cap > 0 && (
            <Progress
              color="warning"
              size="small"
              value={cap}
              max={cap}
              aria-label={`${model.name} messages used`}
              mb="3"
            />
          )}
          <Buttons mb="0">
            {other && (
              <Button
                size="small"
                color="primary"
                onClick={() => onSwitch(other.id)}
              >
                <Icon name={other.icon} />
                <span>Switch to {other.name}</span>
              </Button>
            )}
            {canUpgrade && (
              <Button
                as={Link}
                to={`/plan?plan=${plan === 'plus' ? 'pro' : 'plus'}`}
                size="small"
              >
                <Icon name="bolt" />
                <span>See {plan === 'plus' ? 'Pro' : 'Plus'}</span>
              </Button>
            )}
          </Buttons>
        </Flex>
      </Flex>
    </Box>
  );
}

/** How long the rate limit holds a message back, in seconds. */
export const RATE_WAIT = 20;

/**
 * Too many messages too fast: the message waits, a bar counts the seconds
 * down, and it's sent by itself at the end unless it's cancelled.
 */
export function RateLimitNotice({
  text,
  onSend,
  onCancel,
}: {
  /** The message held back. */
  text: string;
  onSend: () => void;
  onCancel: () => void;
}) {
  const [left, setLeft] = useState(RATE_WAIT);
  useEffect(() => {
    if (left <= 0) {
      onSend();
      return;
    }
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left, onSend]);
  return (
    <Box
      hasShadow={false}
      bgColor="info"
      backgroundColorShade="soft"
      p="4"
      mb="2"
      role="status"
    >
      <Flex gap="3" alignItems="flex-start">
        <Icon
          name="gauge-high"
          textColor="info"
          colorShade="on-scheme"
          mt="1"
        />
        <Flex flexDirection="column" flexGrow="1" style={{ minWidth: 0 }}>
          <Strong>Slow down a little</Strong>
          <Paragraph textSize="7" mt="1" mb="2">
            That’s a lot of messages in a minute. Skimstone will send “{text}”
            by itself in {RATE_WAIT} seconds.
          </Paragraph>
          <Flex alignItems="center" gap="3">
            <Progress
              color="info"
              size="small"
              value={RATE_WAIT - left}
              max={RATE_WAIT}
              aria-label="Time until the message is sent"
              mb="0"
            />
            <Span textSize="7" fontFamily="code">
              0:{String(left).padStart(2, '0')}
            </Span>
            <Button size="small" onClick={onCancel}>
              Cancel
            </Button>
          </Flex>
        </Flex>
      </Flex>
    </Box>
  );
}
