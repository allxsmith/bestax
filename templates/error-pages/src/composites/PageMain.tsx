import type { ReactNode } from 'react';
import { Container, Section } from '@allxsmith/bestax-bulma';

/** A status page's `main`: its words in a column narrow enough to read. */
export function PageMain({ pt, children }: { pt?: '5'; children: ReactNode }) {
  return (
    <main id="main">
      <Section pt={pt}>
        <Container style={{ maxWidth: '55rem' }}>{children}</Container>
      </Section>
    </main>
  );
}
