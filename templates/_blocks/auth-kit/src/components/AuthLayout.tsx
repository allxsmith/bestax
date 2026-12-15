import type { ReactNode } from 'react';
import { Link } from 'react-router';
import {
  Box,
  Column,
  Columns,
  Container,
  Hero,
  Notification,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { authConfig } from '../config.ts';

// The frame every account page sits in: the app's name, then one card.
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
    <Hero size="fullheight">
      <Hero.Body>
        <Container>
          <Columns isCentered>
            <Column sizeTablet="8" sizeDesktop="6" sizeWidescreen="5">
              <Title as="p" size="5" textAlign="centered">
                <Link to="/">{authConfig.appName}</Link>
              </Title>
              <Box>
                <Title as="h1" size="4">
                  {title}
                </Title>
                {intro && <Paragraph mb="4">{intro}</Paragraph>}
                {children}
              </Box>
              {footer && <Paragraph textAlign="centered">{footer}</Paragraph>}
            </Column>
          </Columns>
        </Container>
      </Hero.Body>
    </Hero>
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
