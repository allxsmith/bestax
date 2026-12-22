import { Link, Navigate } from 'react-router';
import {
  Box,
  Button,
  Buttons,
  DescriptionList,
  Flex,
  Icon,
  Paragraph,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { useSession } from '../../blocks/auth-kit';
import {
  money,
  planById,
  priceOf,
  readPick,
  whoOf,
  paidOf,
  renewsOn,
} from '../../account/plans.ts';
import { SetupFrame } from '../../composites/SetupFrame.tsx';

/**
 * What checkout ends on: the plan the visitor is now on and the receipt,
 * which says again that the card was a test card and nothing was charged.
 * Opened on its own, with nothing paid, it shows the demo's own receipt:
 * Plus by the month, on the test card that subscribes.
 */
export function CheckoutDone() {
  const session = useSession();
  const pick = paidOf(readPick(whoOf(session)), session);
  const plan = planById(pick.plan);
  // Free has no receipt.
  if (plan.monthly === 0) return <Navigate to="/plan" replace />;
  return (
    <SetupFrame step={3}>
      <Flex
        flexDirection="column"
        alignItems="center"
        textAlign="centered"
        mx="auto"
        style={{ maxWidth: '28rem' }}
      >
        <Icon
          name="check"
          size="large"
          bgColor="success"
          backgroundColorShade="soft"
          textColor="success"
          colorShade="on-scheme"
          radius="rounded"
          p="5"
          mb="4"
        />
        <Title as="h1" tabIndex={-1} textSize="3" mb="2">
          You’re on {plan.name}
        </Title>
        <Paragraph mb="5">
          {plan.points[0].split(',')[0]}, projects and voice are on. The receipt
          is in Billing too.
        </Paragraph>
        <Box textAlign="left" style={{ width: '100%' }}>
          <Title as="h2" textSize="6" visibility="sr-only" id="receipt-heading">
            Receipt
          </Title>
          <DescriptionList
            aria-labelledby="receipt-heading"
            orientation="horizontal"
            hasDividers
          >
            <DescriptionList.Item
              label="Plan"
              value={`Skimstone ${plan.name}, ${pick.cycle}`}
            />
            <DescriptionList.Item
              label="Card"
              value={
                <>
                  Test card ending{' '}
                  <Span fontFamily="monospace">
                    {pick.paidWith ?? pick.card}
                  </Span>
                </>
              }
            />
            <DescriptionList.Item
              label="Paid"
              value={`${money(priceOf(plan, pick.cycle))}, demo: nothing was charged`}
            />
            <DescriptionList.Item
              label={pick.isEnding ? 'Ends' : 'Renews'}
              value={renewsOn(pick.cycle)}
            />
            <DescriptionList.Item label="Receipt" value="SKM-2026-1220-0042" />
          </DescriptionList>
        </Box>
        <Buttons isCentered mt="2">
          <Button as={Link} to="/app" color="primary">
            <Icon name="pen-to-square" />
            <Span>Start a chat</Span>
          </Button>
          <Button as={Link} to="/app/settings/billing">
            <Icon name="receipt" />
            <Span>See billing</Span>
          </Button>
        </Buttons>
      </Flex>
    </SetupFrame>
  );
}
