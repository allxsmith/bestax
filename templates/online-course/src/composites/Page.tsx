import type { ReactNode } from 'react';
import {
  Block,
  Container,
  Flex,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';

/** A student's page: its name, a line under it, and what's on it. */
export function Page({
  title,
  text,
  aside,
  above,
  children,
}: {
  title: ReactNode;
  text?: ReactNode;
  /** At the end of the heading's row. */
  aside?: ReactNode;
  /** Over the heading, such as the way back. */
  above?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Section pt="5">
      <Container>
        {above}
        <Flex
          justifyContent="space-between"
          alignItems="flex-end"
          flexWrap="wrap"
          gap="4"
          mb="5"
          className="noon-no-print"
        >
          <Block mb="0">
            <Title as="h1" textSize="2" textSizeMobile="3" mb="2">
              {title}
            </Title>
            {text && <Paragraph>{text}</Paragraph>}
          </Block>
          {aside}
        </Flex>
        {children}
      </Container>
    </Section>
  );
}
