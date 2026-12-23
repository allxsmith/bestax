import type { ReactNode } from 'react';
import { Container, Section, SubTitle, Title } from '@allxsmith/bestax-bulma';

/** A page's heading and the line under it, on the scheme's second shade. */
export function PageHead({ title, text }: { title: string; text?: ReactNode }) {
  return (
    <Section bgColor="scheme-main-bis" py="5">
      <Container>
        <Title as="h1" id="page" tabIndex={-1} textSize="3">
          {title}
        </Title>
        {text && (
          <SubTitle as="p" textSize="6" mt="1">
            {text}
          </SubTitle>
        )}
      </Container>
    </Section>
  );
}
