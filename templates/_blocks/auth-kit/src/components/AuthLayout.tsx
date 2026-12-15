import type { ComponentProps, ReactNode } from 'react';
import { Link } from 'react-router';
import {
  Avatar,
  Column,
  Columns,
  Container,
  Divider,
  Flex,
  Hero,
  Icon,
  Notification,
  Paragraph,
  Theme,
  Title,
} from '@allxsmith/bestax-bulma';
import { KeyShield } from '../../../scenes/key-shield';
import { authConfig } from '../config.ts';

// The night sky the art sits on, in both color schemes: the field of the
// scene kit's night palette (#060a1d) as Bulma's hue, saturation and
// lightness. The panel takes it as its own primary color, so a primary Hero
// paints it, and as its scheme's hue, so what sits on it is tinted to
// match. data-theme="dark" gives the panel Bulma's dark scheme whatever the
// page's. All of it is scoped to the panel's wrapper; the page's own colors
// are untouched.
export function NightSky({ children }: { children: ReactNode }) {
  return (
    <Theme
      primaryH="230"
      primaryS="66%"
      primaryL="7%"
      schemeH="230"
      schemeS="40%"
      bulmaVars={{ '--bulma-primary-invert-l': '100%' }}
      data-theme="dark"
    >
      {children}
    </Theme>
  );
}

// The app's mark: a key on a tile, and its name, linking home.
export function Brand({
  onNight = false,
  ...helpers
}: { onNight?: boolean } & Omit<ComponentProps<typeof Flex>, 'children'>) {
  return (
    <Flex alignItems="center" gap="2" {...helpers}>
      <Avatar
        icon={<Icon name="key" />}
        shape="rounded"
        size="32x32"
        color={onNight ? 'white' : 'primary'}
        aria-hidden
      />
      {/* A title, not plain text, so the name keeps the heading color
          rather than taking the link's. */}
      <Link to="/">
        <Title as="p" size="6">
          {authConfig.appName}
        </Title>
      </Link>
    </Flex>
  );
}

// The art beside every signed-out page on a wide screen: the mark, the
// kit's mascot, and the app's pitch under it.
function ArtPanel() {
  return (
    <NightSky>
      <Hero color="primary" size="fullheight">
        <Hero.Head p="6">
          <Brand onNight />
        </Hero.Head>
        <Hero.Body>
          <Container>
            <Columns isCentered>
              <Column size="9">
                <KeyShield />
              </Column>
            </Columns>
          </Container>
        </Hero.Body>
        <Hero.Foot p="6">
          {authConfig.tagline && (
            <Title as="p" size="4" mb="2">
              {authConfig.tagline}
            </Title>
          )}
          <Paragraph textColor="grey-lighter">
            Sign in with a passkey: your fingerprint, face or screen lock, and
            nothing to remember.
          </Paragraph>
        </Hero.Foot>
      </Hero>
    </NightSky>
  );
}

// The same art on a narrow screen, as a band above the form.
function ArtBand() {
  return (
    <NightSky>
      <Hero color="primary">
        <Hero.Body py="3">
          <Columns isCentered isMobile>
            <Column size="half">
              <KeyShield />
            </Column>
          </Columns>
        </Hero.Body>
      </Hero>
    </NightSky>
  );
}

// The frame every signed-out page sits in: the art on one side and the
// page on the other, or the art as a band above it on a narrow screen.
// Bulma's columns stack below the desktop breakpoint, where the panel hides
// and the band shows.
export function AuthLayout({
  title,
  intro,
  children,
  footer,
}: {
  title: string;
  intro?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <Columns isGapless isDesktop mb="0">
      <Column size="5" visibilityTouch="hidden">
        <ArtPanel />
      </Column>
      <Column>
        {/* The page fills the screen, the band included, so on a phone the
            form starts just under the band. */}
        <Hero size="fullheight">
          <Hero.Head visibilityDesktop="hidden">
            <ArtBand />
          </Hero.Head>
          <Hero.Body>
            <Container>
              <Columns isCentered>
                <Column sizeTablet="6" sizeDesktop="8" sizeWidescreen="6">
                  <Brand mb="6" visibilityDesktop="hidden" />
                  {/* textSize, not size: Title's size would make it an h4. */}
                  <Title as="h1" textSize="4" mb="2">
                    {title}
                  </Title>
                  {intro && (
                    <Paragraph textColor="grey" mb="5">
                      {intro}
                    </Paragraph>
                  )}
                  {children}
                  {footer && (
                    <Paragraph textAlign="centered" textColor="grey" mt="5">
                      {footer}
                    </Paragraph>
                  )}
                </Column>
              </Columns>
            </Container>
          </Hero.Body>
        </Hero>
      </Column>
    </Columns>
  );
}

// A line across the form with a word in it: "or", between two ways in.
export function OrDivider({ children }: { children: ReactNode }) {
  return (
    <Flex alignItems="center" gap="3" my="5">
      <Divider flexGrow="1" my="0" aria-hidden />
      <Paragraph
        textSize="7"
        textTransform="uppercase"
        textColor="grey"
        flexShrink="0"
      >
        {children}
      </Paragraph>
      <Divider flexGrow="1" my="0" aria-hidden />
    </Flex>
  );
}

// An action's error, said where the form is. role="alert" so a screen
// reader hears it the moment it appears.
export function FormError({ error }: { error?: string }) {
  if (!error) return null;
  return (
    <Notification color="danger" isLight role="alert" data-testid="error">
      {error}
    </Notification>
  );
}

export function FormNotice({ notice }: { notice?: string }) {
  if (!notice) return null;
  return (
    <Notification color="success" isLight role="status" data-testid="notice">
      {notice}
    </Notification>
  );
}
