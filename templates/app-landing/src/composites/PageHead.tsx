import type { ReactNode } from 'react';
import {
  Column,
  Columns,
  Container,
  Section,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { Eyebrow } from '../blocks/marketing-kit';

/** An inner page's head: a centered tag, its heading and a line, on a band. */
export function PageHead({
  icon,
  eyebrow,
  title,
  text,
}: {
  icon: string;
  eyebrow: string;
  title: ReactNode;
  text: ReactNode;
}) {
  return (
    <Section bgColor="scheme-main-bis" textAlign="centered">
      <Container>
        <Columns isCentered>
          <Column sizeTablet="10" sizeDesktop="8">
            <Eyebrow icon={icon}>{eyebrow}</Eyebrow>
            <Title as="h1" textSize="2" textWeight="bold" mt="4">
              {title}
            </Title>
            <SubTitle as="p" textSize="5" mt="4">
              {text}
            </SubTitle>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
