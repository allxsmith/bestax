import type { ReactNode } from 'react';
import {
  Column,
  Columns,
  Container,
  Paragraph,
  Section,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';

/** The small line over a title. */
export const Over = ({
  children,
  onPhoto,
}: {
  children: ReactNode;
  onPhoto?: boolean;
}) => (
  <Paragraph
    textSize="7"
    textTransform="uppercase"
    textWeight="semibold"
    textColor={onPhoto ? 'white' : undefined}
    mb="2"
  >
    {children}
  </Paragraph>
);

/** A section's head, with room for a button at its end. */
export function Head({
  id,
  over,
  title,
  action,
}: {
  id: string;
  over: string;
  title: string;
  action?: ReactNode;
}) {
  return (
    <Columns isVCentered mb="4">
      <Column>
        <Over>{over}</Over>
        <Title
          as="h2"
          id={id}
          textSize="3"
          fontFamily="secondary"
          textWeight="medium"
          mb="0"
        >
          {title}
        </Title>
      </Column>
      {action && <Column isNarrow>{action}</Column>}
    </Columns>
  );
}

/** An inner page's opening: what it is, its title and a line. */
export function PageHead({
  over,
  title,
  text,
  children,
}: {
  over: string;
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <Section pb="0">
      <Container>
        <Columns>
          <Column sizeDesktop="8">
            <Over>{over}</Over>
            <Title
              as="h1"
              textSize="1"
              textSizeMobile="2"
              fontFamily="secondary"
              textWeight="medium"
            >
              {title}
            </Title>
            <SubTitle as="p" textSize="5" mt="3">
              {text}
            </SubTitle>
          </Column>
        </Columns>
        {children}
      </Container>
    </Section>
  );
}
