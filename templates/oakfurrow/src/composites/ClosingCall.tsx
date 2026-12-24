// The panel a public page ends with, on primary's soft shade: a heading, a
// line and its buttons. The call-to-action block fills with primary itself,
// which is louder than these pages are.
import type { ReactNode } from 'react';
import {
  Block,
  Box,
  Buttons,
  Column,
  Columns,
  Container,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';

export function ClosingCall({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  /** The buttons. */
  children: ReactNode;
}) {
  return (
    <Section>
      <Container>
        <Box
          hasShadow={false}
          bgColor="primary"
          backgroundColorShade="soft"
          p="6"
          mb="0"
        >
          <Columns isDesktop isVCentered>
            <Column>
              <Title
                as="h2"
                textSize="3"
                textWeight="bold"
                textColor="primary"
                colorShade="bold"
                mb="2"
              >
                {title}
              </Title>
              <Paragraph textColor="primary" colorShade="bold">
                {text}
              </Paragraph>
            </Column>
            <Column isNarrow>
              <Block mb="0">
                <Buttons>{children}</Buttons>
              </Block>
            </Column>
          </Columns>
        </Box>
      </Container>
    </Section>
  );
}
