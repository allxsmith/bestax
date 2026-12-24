// How a public page opens: a tag, its heading, and a line beside it from the
// desktop up.
import type { ReactNode } from 'react';
import {
  Column,
  Columns,
  Container,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { Eyebrow } from '../blocks/marketing-kit';

export function PageOpening({
  icon,
  eyebrow,
  title,
  text,
  children,
}: {
  icon: string;
  eyebrow: string;
  title: string;
  text: string;
  /** What the page is for, under its heading. */
  children?: ReactNode;
}) {
  return (
    <Section>
      <Container>
        <Eyebrow icon={icon}>{eyebrow}</Eyebrow>
        <Columns isDesktop isVCentered mt="4" mb="5">
          <Column sizeDesktop="7">
            <Title as="h1" textSize="1" textSizeMobile="2" textWeight="bold">
              {title}
            </Title>
          </Column>
          <Column sizeDesktop="5">
            <Paragraph textSize="5">{text}</Paragraph>
          </Column>
        </Columns>
        {children}
      </Container>
    </Section>
  );
}
