import { useState, type FormEvent } from 'react';
import { useOutletContext } from 'react-router';
import {
  Button,
  Column,
  Columns,
  Container,
  EmptyState,
  Icon,
  Input,
  Modal,
  Paragraph,
  Section,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { PricingPlans } from '../blocks/pricing';
import { focusOnArrival } from '../composites/focusOnArrival';
import { PLANS } from '../content';
import type { Frame } from '../Layout';
import { useSay } from '../composites/useSay';

type Plan = (typeof PLANS)[number];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * The step after a paid plan's button: an email, then a word of thanks. No
 * payment is taken, so put your checkout where the form is sent.
 */
function Join({ plan, onClose }: { plan: Plan; onClose: () => void }) {
  const [email, setEmail] = useState('');
  const [problem, setProblem] = useState('');
  const [sent, setSent] = useState(false);
  const [say, said] = useSay();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!EMAIL.test(email.trim())) {
      const wrong = 'Enter an email address, like you@example.com.';
      setProblem(wrong);
      say(wrong);
      return;
    }
    setSent(true);
  };
  if (sent)
    return (
      <Modal active type="card" onClose={onClose} modalCardTitle="Thank you">
        <div ref={focusOnArrival} tabIndex={-1}>
          <EmptyState
            icon={<Icon name="heart" />}
            title={`You’re in the ${plan.name.toLowerCase()} plan`}
            description={`Your private feed and this month’s bonus episode are on their way to ${email.trim()}.`}
          >
            <EmptyState.Actions>
              <Button color="primary" onClick={onClose}>
                Done
              </Button>
            </EmptyState.Actions>
          </EmptyState>
        </div>
      </Modal>
    );
  return (
    <Modal
      active
      type="card"
      onClose={onClose}
      modalCardTitle={`${plan.ask}, $${plan.price} a month`}
    >
      <form noValidate onSubmit={submit}>
        {said}
        <Input
          label="Your email"
          type="email"
          id="join-email"
          iconLeftName="envelope"
          placeholder="you@example.com"
          autoComplete="email"
          value={email}
          onChange={event => setEmail(event.target.value)}
          message={problem || 'We send your private feed here.'}
          messageColor={problem ? 'danger' : undefined}
          color={problem ? 'danger' : undefined}
          aria-invalid={problem ? true : undefined}
        />
        <Button type="submit" color="primary" mt="4">
          <Icon name="heart" />
          <span>Start supporting</span>
        </Button>
      </form>
    </Modal>
  );
}

/** The three ways to listen, and what the paid ones add. */
export function Support() {
  const { follow } = useOutletContext<Frame>();
  const [joining, setJoining] = useState<Plan | null>(null);
  return (
    <Section>
      <Container>
        <Columns isCentered>
          <Column sizeTablet="10" sizeDesktop="7" textAlign="centered">
            <Tag isRounded>
              <Icon name="hand-holding-heart" />
              <span>Listener supported</span>
            </Tag>
            <Title as="h1" textSize="2" mt="3" isSpaced>
              Keep the show independent
            </Title>
            <Paragraph textSize="5" mb="6">
              Every episode costs about a month of studio time. Supporters cover
              it, so we never run ads.
            </Paragraph>
          </Column>
        </Columns>
        <PricingPlans
          plans={PLANS}
          unit="a month"
          billing={false}
          action={shown => {
            const plan = PLANS.find(other => other.name === shown.name)!;
            return (
              <Button
                color={plan.popular ? 'white' : 'primary'}
                isOutlined={!plan.popular}
                isFullwidth
                onClick={() => (plan.price ? setJoining(plan) : follow())}
              >
                {plan.ask}
              </Button>
            );
          }}
        />
      </Container>
      {joining && (
        <Join
          key={joining.id}
          plan={joining}
          onClose={() => setJoining(null)}
        />
      )}
    </Section>
  );
}
