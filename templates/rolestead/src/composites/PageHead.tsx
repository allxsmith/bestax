import type { ReactNode } from 'react';
import { Container, Section, SubTitle, Title } from '@allxsmith/bestax-bulma';

/** A page's heading and the line under it, on the scheme's second shade. */
export function PageHead({ title, text }: { title: string; text?: ReactNode }) {
  return (
    <Section bgColor="scheme-main-bis" py="6">
      <Container>
        <Title as="h1" textSize="2">
          {title}
        </Title>
        {text && (
          <SubTitle as="p" textSize="5">
            {text}
          </SubTitle>
        )}
      </Container>
    </Section>
  );
}
