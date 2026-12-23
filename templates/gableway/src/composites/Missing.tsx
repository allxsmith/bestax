import type { ReactNode } from 'react';
import { Container, EmptyState, Icon, Section } from '@allxsmith/bestax-bulma';

/** A whole page with nothing to show but why, and the way on. */
export function Missing({
  icon,
  title,
  description,
  children,
}: {
  icon: string;
  title: string;
  description: string;
  /** The button that leads on. */
  children: ReactNode;
}) {
  return (
    <Section>
      <Container>
        <EmptyState
          icon={<Icon name={icon} size="large" />}
          color="primary"
          title={title}
          titleAs="h1"
          description={description}
        >
          {children}
        </EmptyState>
      </Container>
    </Section>
  );
}
