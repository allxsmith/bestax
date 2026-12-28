import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  Flex,
  Icon,
  Section,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { CallToAction } from '../blocks/call-to-action';
import { FeatureGrid } from '../blocks/feature-grid';
import { SplitHero } from '../blocks/hero';
import { Band, SectionHead, SoftTag } from '../blocks/marketing-kit';
import { SectionBox } from '../blocks/section-box';
import { Steps } from '../blocks/steps';
import { KeyShield } from '../scenes/key-shield';

// Each is something the demo does: nothing here is a promise it can't keep.
const GUARDS = [
  {
    icon: 'fingerprint',
    title: 'Passkeys',
    text: 'Sign in with your face, your fingerprint or a security key. There is no password to steal.',
  },
  {
    icon: 'mobile-screen-button',
    title: 'A second step',
    text: 'A code from your authenticator app, with recovery codes for the day you lose the phone.',
  },
  {
    icon: 'user-check',
    title: 'Asked again',
    text: 'Sending coins out, or changing how you sign in, asks who you are again, even when you already are signed in.',
  },
  {
    icon: 'laptop',
    title: 'Every device, listed',
    text: "See where you're signed in, and sign out anywhere you don't know.",
  },
  {
    icon: 'clock',
    title: 'Signed out when idle',
    text: 'Leave it open on a train, and after 15 minutes the account closes itself.',
  },
  {
    icon: 'snowflake',
    title: 'A card that freezes',
    text: 'One switch stops the card, and the same one starts it.',
  },
];

const DEVICES = [
  {
    icon: 'laptop',
    name: 'Laptop, in a browser',
    detail: 'This one, now',
    current: true,
  },
  {
    icon: 'mobile-screen-button',
    name: 'Phone',
    detail: 'Last seen yesterday',
  },
  {
    icon: 'tablet-screen-button',
    name: 'Tablet',
    detail: 'Last seen last week',
  },
];

const NEVER = [
  'For your password, a code or a recovery code, by email, phone or chat',
  'To move coins somewhere “safe”',
  'To hurry. A real warning can wait while you check it',
  'To install something so we can see your screen',
];

const KEPT = [
  'Your demo accounts and their passwords, in this browser only',
  'Your orders, coins and card settings, in this browser too',
  'Passkeys, on your own device, where you can delete them',
  'No copy anywhere else, so nobody can restore it',
];

const FIRST = [
  {
    icon: 'snowflake',
    title: 'Freeze the card',
    text: 'One switch, on the Card page. Nothing goes through until you turn it off.',
  },
  {
    icon: 'right-from-bracket',
    title: 'Sign out everywhere else',
    text: 'Under Security, one button ends every session but yours. Then change your password, or add a passkey.',
  },
  {
    icon: 'list-check',
    title: 'Look through your orders',
    text: "Cancel anything still waiting that isn't yours.",
  },
];

/** How the account is guarded, and what to do when something looks wrong. */
export function Security() {
  return (
    <>
      <SplitHero
        eyebrow={
          <SoftTag icon="shield-halved" isRounded>
            Security
          </SoftTag>
        }
        title="Your account, behind more than a password."
        text="Passkeys, a second step, and a check before anything important. All of it works in the demo, and none of it guards real money."
        actions={
          <Buttons>
            <Button as={Link} to="/sign-up" color="primary" size="medium">
              Try it in the demo
            </Button>
            <Button as={Link} to="#wrong" size="medium">
              <Icon name="triangle-exclamation" />
              <Span>Something&apos;s wrong</Span>
            </Button>
          </Buttons>
        }
        art={
          // The scene keeps its own night sky in both color modes, so its
          // panel is dark in both.
          <Box bgColor="black-bis" p="0" mb="0" overflow="hidden">
            <KeyShield palette="aurora" />
          </Box>
        }
      />

      <Band tone="soft" aria-labelledby="guards-title">
        <SectionHead
          id="guards-title"
          align="left"
          title="What guards the account"
        />
        <FeatureGrid features={GUARDS} />
      </Band>

      <Band aria-labelledby="devices-title">
        <Columns isDesktop isVCentered gap="6">
          <Column sizeDesktop="6">
            <SectionHead
              id="devices-title"
              align="left"
              eyebrow="In the app"
              title="See everywhere you're signed in"
              text="Your Security page lists each device and when it was last there. One button signs the others out."
            />
            <Button as={Link} to="/app/account/security">
              <Span>Open your Security page</Span>
              <Icon name="arrow-right" />
            </Button>
          </Column>
          <Column>
            <SectionBox
              icon="laptop"
              title="Signed in on"
              note="An example"
              level="h3"
            >
              {DEVICES.map(({ icon, name, detail, current }) => (
                <Flex key={name} alignItems="center" gap="4" py="2">
                  <Icon name={icon} textColor="grey" />
                  <Block mb="0" flexGrow="1">
                    <Strong display="block">{name}</Strong>
                    <Span textSize="7">{detail}</Span>
                  </Block>
                  {current && <SoftTag color="success">Current</SoftTag>}
                </Flex>
              ))}
            </SectionBox>
          </Column>
        </Columns>
      </Band>

      <Band tone="muted" aria-label="What we ask for, and what we keep">
        <Columns isDesktop>
          {[
            {
              icon: 'comment-slash',
              title: "What we'd never ask",
              note: 'Good to know on any site, real or not',
              mark: 'xmark',
              color: 'danger' as const,
              lines: NEVER,
            },
            {
              icon: 'box-archive',
              title: 'What this demo keeps',
              note: 'There is no server behind it',
              mark: 'check',
              color: 'success' as const,
              lines: KEPT,
            },
          ].map(({ icon, title, note, mark, color, lines }) => (
            <Column key={title}>
              <SectionBox
                icon={icon}
                title={title}
                note={note}
                level="h2"
                style={{ height: '100%' }}
              >
                <ul>
                  {lines.map(line => (
                    <li key={line}>
                      <Flex gap="3" mb="3">
                        <Icon name={mark} textColor={color} />
                        <Span>{line}</Span>
                      </Flex>
                    </li>
                  ))}
                </ul>
              </SectionBox>
            </Column>
          ))}
        </Columns>
      </Band>

      <Band id="wrong" aria-labelledby="wrong-title">
        <SectionHead
          id="wrong-title"
          align="left"
          title="If something looks wrong"
          text="In this order. Each takes a moment."
        />
        <Steps steps={FIRST} label="What to do first" />
        <Buttons>
          <Button as={Link} to="/app/card">
            Open Card
          </Button>
          <Button as={Link} to="/app/account/security">
            Open Security
          </Button>
          <Button as={Link} to="/app/orders">
            Open Orders
          </Button>
        </Buttons>
      </Band>

      <Section pt="0" aria-labelledby="help-more">
        <Container>
          <CallToAction
            titleId="help-more"
            title="Still wondering?"
            text="The help center has a short page on passkeys, the second step and signing out a device."
            actions={
              <Buttons>
                <Button as={Link} to="/help" color="white" size="medium">
                  Help center
                </Button>
                <Button
                  as={Link}
                  to="/legal/privacy"
                  color="white"
                  isOutlined
                  size="medium"
                >
                  Privacy policy
                </Button>
              </Buttons>
            }
          />
        </Container>
      </Section>
    </>
  );
}
