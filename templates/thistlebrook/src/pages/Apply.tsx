import { Link } from 'react-router';
import {
  Block,
  Box,
  Breadcrumb,
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  Divider,
  Flex,
  Icon,
  IconText,
  Paragraph,
  Section,
  Span,
  Strong,
  Timeline,
  Title,
} from '@allxsmith/bestax-bulma';
import { Callout } from '../blocks/fintech-kit';
import { CardFace } from '../composites/CardFace';

const STEPS = [
  {
    icon: 'user',
    title: 'About you',
    text: 'A name and an address, already filled in with an invented applicant.',
    time: '1 min',
  },
  {
    icon: 'briefcase',
    title: 'Your income',
    text: 'A made-up figure, which is all the decision goes by.',
    time: '1 min',
  },
  {
    icon: 'scale-balanced',
    title: 'A decision',
    text: 'Approved, declined or a closer look, right away.',
    time: 'Instant',
  },
  {
    icon: 'file-signature',
    title: 'The terms',
    text: 'Read the rates and fees, then agree.',
    time: '2 min',
  },
  {
    icon: 'palette',
    title: 'Your card',
    text: 'Pick a design and the name to print on it.',
    time: '1 min',
  },
];

/** The way into the application: its steps, that it's a demo, and the card. */
export function Apply() {
  return (
    <Section>
      <Container>
        <Columns>
          <Column sizeDesktop="7">
            <Breadcrumb separator="arrow" aria-label="Breadcrumb" mb="4">
              <li>
                <Link to="/#cards">Cards</Link>
              </li>
              <li>
                <Link to="/card">Everyday card</Link>
              </li>
              <li className="is-active">
                <Link to="/apply" aria-current="page">
                  Apply
                </Link>
              </li>
            </Breadcrumb>
            <Title as="h1" textSize="1" textSizeMobile="2">
              Apply for the Everyday card
            </Title>
            <Paragraph textSize="5" textColor="grey" mb="5">
              About five minutes, and you&apos;ll see a decision as soon as you
              give an income.
            </Paragraph>
            <Timeline mb="5" titleAs="h2" aria-label="The application's steps">
              {STEPS.map((step, at) => (
                <Timeline.Item
                  key={step.title}
                  color="primary"
                  icon={<Icon name={step.icon} size="small" />}
                  title={`${at + 1}. ${step.title}`}
                  time={step.time}
                >
                  <Paragraph textColor="grey">{step.text}</Paragraph>
                </Timeline.Item>
              ))}
            </Timeline>
            <Callout
              color="warning"
              icon="flask"
              title="This application is a demo"
            >
              No credit check runs, and nothing leaves your browser. The answers
              start filled in with an invented applicant, so there&apos;s no
              need to give your own.
            </Callout>
            <Buttons mt="5">
              <Button as={Link} to="/apply/form" color="primary" size="medium">
                <Span>Start the application</Span>
                <Icon name="arrow-right" />
              </Button>
              <Button as={Link} to="/sign-in" size="medium" color="ghost">
                Sign in instead
              </Button>
            </Buttons>
          </Column>
          <Column sizeDesktop="5">
            <Box p="5">
              <CardFace />
              <Title as="h2" textSize="5" mt="4" mb="3">
                Everyday card
              </Title>
              {[
                '2% back on everything, 3% on groceries',
                'No annual fee',
                "A virtual card as soon as you're approved",
              ].map(point => (
                <Flex key={point} gap="2" mb="2">
                  <Icon name="check" size="small" textColor="success" />
                  <Span>{point}</Span>
                </Flex>
              ))}
              <Divider my="4" />
              <Paragraph textSize="7" textColor="grey">
                Demo APR <Strong>21.49%</Strong>, variable ·{' '}
                <Link to="/card">Rates and fees</Link>
              </Paragraph>
            </Box>
            <Box hasShadow={false} bgColor="scheme-main-bis">
              <Title as="h2" textSize="6" mb="3">
                <IconText
                  iconProps={{ name: 'list-check', textColor: 'primary' }}
                >
                  What you&apos;ll need
                </IconText>
              </Title>
              {[
                ['id-card', 'An invented name'],
                ['house', 'An invented address'],
                ['sack-dollar', 'A yearly income, any number'],
              ].map(([icon, need]) => (
                <Block key={need} mb="2">
                  <IconText iconProps={{ name: icon, textColor: 'grey' }}>
                    {need}
                  </IconText>
                </Block>
              ))}
            </Box>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
