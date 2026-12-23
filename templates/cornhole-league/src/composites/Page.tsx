import type { ReactNode } from 'react';
import { Container, Section } from '@allxsmith/bestax-bulma';

/** An inner page's body: a Section around a Container. */
export function Page({ children }: { children: ReactNode }) {
  return (
    <Section>
      <Container>{children}</Container>
    </Section>
  );
}
