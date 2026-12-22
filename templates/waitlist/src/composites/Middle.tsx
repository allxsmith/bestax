import type { ReactNode } from 'react';
import { Column, Columns, Container, Section } from '@allxsmith/bestax-bulma';

/** A page with one thing to do, in a narrow column down the middle. */
export function Middle({
  isWide,
  children,
}: {
  isWide?: boolean;
  children: ReactNode;
}) {
  return (
    <Section>
      <Container>
        <Columns isCentered>
          <Column
            sizeTablet={isWide ? '10' : '8'}
            sizeDesktop={isWide ? '8' : '6'}
          >
            {children}
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
