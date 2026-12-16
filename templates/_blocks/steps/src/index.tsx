/**
 * Steps: how something works, in order. Numbered Cards side by side from the
 * tablet up and stacked on a phone, each with its number, a heading and an
 * icon, a line, and below them room for a small picture built from real
 * components, such as the file cards a first step adds.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import type { ReactNode } from 'react';
import {
  Block,
  Box,
  Card,
  Column,
  Columns,
  Icon,
  Paragraph,
  Span,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';

export interface Step {
  /** A Font Awesome icon's name, shown beside the heading. */
  icon?: string;
  title: string;
  text: ReactNode;
  /** A small picture of the step, on the scheme's second shade under its line. */
  picture?: ReactNode;
}

export function Steps({
  steps,
  headingLevel = 'h3',
  label = 'Steps',
}: {
  steps: Step[];
  headingLevel?: 'h2' | 'h3';
  /** What the list is called, for a screen reader. */
  label?: string;
}) {
  return (
    <Columns isMultiline role="list" aria-label={label}>
      {steps.map((step, index) => (
        <Column
          key={`${index}-${step.title}`}
          sizeTablet="one-third"
          role="listitem"
        >
          <Card fullHeight display="flex" flexDirection="column">
            <Card.Content flexGrow="1" display="flex" flexDirection="column">
              <Block display="flex" alignItems="center" gap={3} mb="3">
                <Tag isRounded color="primary" size="medium" textWeight="bold">
                  <span aria-hidden="true">{index + 1}</span>
                  <Span visibility="sr-only">Step {index + 1}:</Span>
                </Tag>
                <Title
                  as={headingLevel}
                  textSize="5"
                  textWeight="semibold"
                  mb="0"
                >
                  {step.title}
                </Title>
                {step.icon && (
                  <Icon
                    name={step.icon}
                    textColor="primary"
                    colorShade="on-scheme"
                    textSize="5"
                    ml="auto"
                  />
                )}
              </Block>
              <Paragraph>{step.text}</Paragraph>
              {step.picture && (
                <Box
                  bgColor="scheme-main-bis"
                  shadow="shadowless"
                  p="4"
                  mt="5"
                  mb="0"
                  flexGrow="1"
                >
                  {step.picture}
                </Box>
              )}
            </Card.Content>
          </Card>
        </Column>
      ))}
    </Columns>
  );
}
