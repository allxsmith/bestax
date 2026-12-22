import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import {
  Block,
  Button,
  Flex,
  Icon,
  IconText,
  Paragraph,
  RadioCard,
  Radios,
  SegmentedControl,
  Span,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { useSession } from '../../blocks/auth-kit';
import {
  SETUP_PLANS,
  isPlanId,
  priceOf,
  readPick,
  savePick,
  usePaid,
  whoOf,
  type Cycle,
  type PlanId,
} from '../../account/plans.ts';
import { PERSON } from '../../chat/seed.ts';
import { SetupFrame } from '../../composites/SetupFrame.tsx';

/**
 * Choosing a plan, after signing up or from Billing: by the month or the
 * year, Free, Plus or Pro as cards to pick from. Free goes straight to the
 * app, and a paid plan goes on to checkout.
 */
export function Plan() {
  const session = useSession();
  const navigate = useNavigate();
  // A button on the pricing page names its plan in the address.
  const [params] = useSearchParams();
  const [pick, setPick] = useState(() => {
    const kept = readPick(whoOf(session));
    const asked = params.get('plan');
    return isPlanId(asked) ? { ...kept, plan: asked } : kept;
  });
  const first = (session?.user.name ?? PERSON.name).split(' ')[0];
  const plan = SETUP_PLANS.find(p => p.id === pick.plan) ?? SETUP_PLANS[1];
  const paid = usePaid();
  // Choosing Free while a paid plan runs ends that plan.
  const isLeaving = plan.monthly === 0 && paid.plan !== 'free';
  const go = () => {
    const who = whoOf(session);
    if (isLeaving) {
      // What was paid for lasts to its end, and Billing says when.
      savePick({ ...pick, paid: { ...paid, isEnding: true } }, who);
      navigate('/app/settings/billing');
      return;
    }
    // The choice only: what was paid before stays as it was.
    savePick(pick, who);
    navigate(plan.monthly === 0 ? '/app' : '/checkout');
  };
  return (
    <SetupFrame step={1}>
      <Block mx="auto" style={{ maxWidth: '36rem' }}>
        <Title as="h1" tabIndex={-1} textSize="3" mb="2">
          Pick a plan, {first}
        </Title>
        <Paragraph mb="4">
          You can change it whenever you like. Free needs no card.
        </Paragraph>
        <Flex alignItems="center" gap="3" flexWrap="wrap" mb="4">
          <SegmentedControl
            aria-label="Billed"
            color="primary"
            value={pick.cycle}
            onChange={cycle =>
              setPick(now => ({ ...now, cycle: cycle as Cycle }))
            }
          >
            <SegmentedControl.Segment value="monthly">
              Monthly
            </SegmentedControl.Segment>
            <SegmentedControl.Segment value="yearly">
              Yearly
            </SegmentedControl.Segment>
          </SegmentedControl>
          <IconText
            iconProps={{ name: 'gift' }}
            flexWrap="nowrap"
            display="inline-flex"
            textColor="success"
            colorShade="on-scheme"
            textSize="7"
          >
            Yearly: 2 months free
          </IconText>
        </Flex>
        <Radios
          label="Plan"
          name="plan"
          // One card to a row, at every width.
          className="is-flex-direction-column is-align-items-stretch"
          value={pick.plan}
          onChange={(value: string) =>
            setPick(now => ({ ...now, plan: value as PlanId }))
          }
        >
          {SETUP_PLANS.map(option => {
            const price = priceOf(option, pick.cycle);
            return (
              <RadioCard
                key={option.id}
                value={option.id}
                color="primary"
                title={
                  <Flex
                    alignItems="center"
                    justifyContent="space-between"
                    gap="3"
                    flexWrap="wrap"
                  >
                    <Span>
                      {option.name}
                      {option.popular && (
                        <Tag color="primary" isLight isRounded ml="2" mb="0">
                          Most picked
                        </Tag>
                      )}
                    </Span>
                    <Span>
                      {price === 0
                        ? '$0'
                        : `$${price} / ${pick.cycle === 'yearly' ? 'year' : 'month'}`}
                    </Span>
                  </Flex>
                }
                description={option.line}
              >
                <Flex columnGap="4" rowGap="1" flexWrap="wrap" mt="2">
                  {option.points.slice(0, 2).map(point => (
                    <IconText
                      key={point}
                      iconProps={{ name: 'check', size: 'small' }}
                      flexWrap="nowrap"
                      display="inline-flex"
                      textSize="7"
                      textColor="grey"
                    >
                      {point}
                    </IconText>
                  ))}
                </Flex>
              </RadioCard>
            );
          })}
        </Radios>
        <Paragraph textSize="7" mt="4">
          Setting up for a team? <Link to="/app/settings/team">See Team</Link>
        </Paragraph>
        <Flex justifyContent="space-between" gap="3" mt="5">
          <Button as={Link} to="/app">
            <Icon name="arrow-left" />
            <Span>Back</Span>
          </Button>
          <Button color="primary" onClick={go}>
            <Span>
              {isLeaving
                ? 'Move to Free'
                : plan.monthly === 0
                  ? 'Start on Free'
                  : `Continue with ${plan.name}`}
            </Span>
            <Icon name="arrow-right" />
          </Button>
        </Flex>
      </Block>
    </SetupFrame>
  );
}
