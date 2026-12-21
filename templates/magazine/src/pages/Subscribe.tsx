import { Link as RouterLink } from 'react-router';
import {
  Button,
  Column,
  Columns,
  Container,
  Icon,
  Paragraph,
  Section,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { AskUs, Faq } from '../blocks/faq';
import { PricingPlans } from '../blocks/pricing';
import { PLANS, QUESTIONS, SITE } from '../content';

const ASK: Record<string, string> = {
  letter: 'Get the letter',
  reader: 'Become a reader',
  patron: 'Become a patron',
};

/**
 * The plans and the questions people ask before they pick one. A plan's
 * button goes to the welcome page: put your checkout between the two.
 */
export function Subscribe() {
  return (
    <>
      <Section>
        <Container>
          <Columns isCentered>
            <Column sizeTablet="10" sizeDesktop="7" textAlign="centered">
              <Tag isRounded>
                <Icon name="feather-pointed" />
                <span>Reader supported</span>
              </Tag>
              <Title
                as="h1"
                textSize="1"
                textSizeMobile="2"
                textWeight="semibold"
                fontFamily="secondary"
                mt="3"
                isSpaced
              >
                Read Inkhollow your way
              </Title>
              <Paragraph textSize="5" fontFamily="secondary" mb="5">
                No ads and no paywall on the letter. Subscribers pay the
                writers, and get every story and the whole archive.
              </Paragraph>
            </Column>
          </Columns>
          <PricingPlans
            plans={PLANS}
            unit="a month"
            action={plan => {
              const id = PLANS.find(other => other.name === plan.name)!.id;
              return (
                <Button
                  as={RouterLink}
                  to={`/subscribe/welcome?plan=${id}`}
                  color={plan.popular ? 'white' : 'primary'}
                  isOutlined={!plan.popular}
                  isFullwidth
                >
                  {ASK[id]}
                </Button>
              );
            }}
          />
        </Container>
      </Section>
      <Section bgColor="scheme-main-bis">
        <Container>
          <Faq
            questions={QUESTIONS}
            head={
              <Title
                as="h2"
                textSize="3"
                textWeight="semibold"
                fontFamily="secondary"
              >
                Questions
              </Title>
            }
            aside={
              <AskUs icon="envelope" title="Something else?">
                Write to <a href={`mailto:${SITE.email}`}>{SITE.email}</a> and
                an editor will answer.
              </AskUs>
            }
          />
        </Container>
      </Section>
    </>
  );
}
