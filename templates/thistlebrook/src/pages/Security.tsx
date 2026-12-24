import { Link } from 'react-router';
import {
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  Flex,
  Icon,
  Paragraph,
  Section,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { FeatureGrid } from '../blocks/feature-grid';
import { Callout } from '../blocks/fintech-kit';
import { Band, SectionHead } from '../blocks/marketing-kit';
import { PageOpener } from '../composites/PageOpener';

const BUILT_IN = [
  {
    icon: 'fingerprint',
    title: 'Passkeys',
    text: "Sign in with your face or a fingerprint. There's no password to steal.",
  },
  {
    icon: 'user-check',
    title: 'A second check where it counts',
    text: "Showing the card's full number asks that it's you, even when you're signed in.",
  },
  {
    icon: 'eye-slash',
    title: 'Numbers that hide again',
    text: "The card number shows for a minute, then it's gone from the screen.",
  },
  {
    icon: 'snowflake',
    title: 'Freeze in a tap',
    text: 'New purchases stop at once. Your bills keep going through.',
  },
  {
    icon: 'laptop',
    title: 'Every device in one list',
    text: "See where you're signed in, and sign any of them out.",
  },
  {
    icon: 'mobile-screen',
    title: 'Two-factor sign-in',
    text: 'A code from an app on your phone, on top of your password.',
  },
];

const SIDES = [
  {
    title: 'Never from us',
    icon: 'xmark',
    color: 'danger',
    points: [
      'Asking for your password or a sign-in code',
      'Telling you to move money to a safe account',
      'Wanting gift cards, for anything at all',
      'Rushing you, or telling you to keep it secret',
    ],
  },
  {
    title: 'This is us',
    icon: 'check',
    color: 'success',
    points: [
      'A message inside the app, once you sign in',
      'A note that a statement is ready, with no link to pay',
      'A check that it was you, when something looks odd',
      'Time to hang up, think, and open the app yourself',
    ],
  },
] as const;

export function Security() {
  return (
    <>
      <Section>
        <Container>
          <PageOpener
            icon="shield-halved"
            eyebrow="Security"
            title="How we keep your money yours"
            text="What we do, what you can turn on, and what to do in the next two minutes if something looks wrong."
          />
          <Callout
            color="danger"
            icon="triangle-exclamation"
            title="Something looks wrong?"
            action={
              <Buttons mb="0">
                <Button as={Link} to="/app/cards" color="primary">
                  <Icon name="snowflake" />
                  <Span>Freeze a card</Span>
                </Button>
                <Button as={Link} to="/app/account/security">
                  See who&apos;s signed in
                </Button>
              </Buttons>
            }
          >
            <Paragraph>
              Freeze the card first. It takes one tap, and one more undoes it.
              Then change your password and look over the last few payments.
            </Paragraph>
          </Callout>
        </Container>
      </Section>
      <Band tone="muted" aria-labelledby="built-in-title">
        <SectionHead
          id="built-in-title"
          align="left"
          eyebrow="Built in"
          title="Ready on every account"
        />
        <FeatureGrid features={BUILT_IN} />
      </Band>
      <Band id="scams" aria-labelledby="scams-title">
        <SectionHead
          id="scams-title"
          align="left"
          eyebrow="Spot a scam"
          title="What we'll never do"
          text="Most thieves don't break in. They call and ask."
        />
        <Columns>
          {SIDES.map(({ title, icon, color, points }) => (
            <Column key={title} sizeTablet="half">
              <Box p="5" mb="0" style={{ height: '100%' }}>
                <Title as="h3" textSize="5">
                  {title}
                </Title>
                {points.map(point => (
                  <Flex key={point} gap="2" mb="3">
                    <Icon
                      name={icon}
                      textColor={color}
                      colorShade="on-scheme"
                    />
                    <Span>{point}</Span>
                  </Flex>
                ))}
              </Box>
            </Column>
          ))}
        </Columns>
      </Band>
    </>
  );
}
