import { useEffect, type ReactNode } from 'react';
import { Link, Outlet, useNavigationType } from 'react-router';
import {
  Box,
  Button,
  Container,
  EmptyState,
  Flex,
  Navbar,
  Section,
  Steps,
} from '@allxsmith/bestax-bulma';
import { hasSeat } from '../account/plans.ts';
import { useSession } from '../blocks/auth-kit';
import { SchemeToggle } from '../blocks/color-scheme';
import { BrandLink } from './Brand.tsx';

const STEPS = ['Account', 'Plan', 'Payment', 'Done'];

/**
 * The page round choosing a plan and paying for it: the brand, how far
 * along the visitor is, and the page's content on a quiet ground.
 */
export function SetupFrame({
  step,
  children,
}: {
  /**
   * The step this page is, counted from 0: Plan is 1. A page that is no
   * step of setting up, such as changing a card later, leaves it out.
   */
  step?: number;
  children: ReactNode;
}) {
  // The button that led here went with its page, so the focus goes to this
  // page's title. A page the browser loaded or went back to keeps its own.
  const type = useNavigationType();
  useEffect(() => {
    if (type !== 'POP' && document.activeElement === document.body)
      document.querySelector<HTMLElement>('main h1')?.focus();
  }, [type]);
  return (
    <Box
      hasShadow={false}
      radius="radiusless"
      p="0"
      mb="0"
      display="flex"
      flexDirection="column"
      bgColor="scheme-main-bis"
      style={{ minHeight: '100vh' }}
    >
      <Navbar aria-label="Setting up" hasShadow>
        <Container>
          <Flex
            alignItems="center"
            justifyContent="space-between"
            gap="4"
            px="4"
            py="2"
            flexGrow="1"
          >
            <BrandLink to="/" compact />
            {step !== undefined && (
              <Steps
                aria-label="Setting up your account"
                size="small"
                // The page that says it's done has every step behind it.
                value={step === STEPS.length - 1 ? STEPS.length : step}
                items={STEPS.map(label => ({ label }))}
                mobileMode="minimal"
                style={{ flex: '1 1 0', maxWidth: '30rem', minWidth: 0 }}
              />
            )}
            <SchemeToggle />
          </Flex>
        </Container>
      </Navbar>
      <Flex as="main" flexDirection="column" flexGrow="1">
        <Section>
          <Container>{children}</Container>
        </Section>
      </Flex>
    </Box>
  );
}

/**
 * The pages for choosing and paying for a plan. The team's owner pays for
 * everyone in it, so its admins and members are told so instead.
 */
export function OwnPlan() {
  if (!hasSeat(useSession())) return <Outlet />;
  return (
    <SetupFrame>
      <EmptyState
        icon="users"
        title="Your team has you covered"
        description="You're on Plus through your team, and its owner looks after the plan."
      >
        <Button as={Link} to="/app" color="primary">
          Go to Skimstone
        </Button>
      </EmptyState>
    </SetupFrame>
  );
}
