/**
 * Questions and answers, in Collapses that keep one open at a time, beside
 * a head and a box for whatever the list doesn't answer.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import { useState, type ReactNode } from 'react';
import {
  Block,
  Box,
  Collapse,
  Collapses,
  Column,
  Columns,
  Flex,
  Icon,
  Paragraph,
  Strong,
} from '@allxsmith/bestax-bulma';

export interface Question {
  question: string;
  answer: ReactNode;
}

export function Faq({
  questions,
  head,
  aside,
}: {
  questions: Question[];
  /** The section's head, on the left from the desktop up. */
  head: ReactNode;
  /** Under the head: who to ask about what the list doesn't answer. */
  aside?: ReactNode;
}) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <Columns isDesktop gap="6">
      <Column size="5">
        {head}
        {aside}
      </Column>
      <Column>
        <Collapses value={open} onChange={setOpen}>
          {questions.map(({ question, answer }, index) => (
            <Collapse
              key={question}
              bordered
              mb="2"
              trigger={
                <Flex
                  p="4"
                  justifyContent="space-between"
                  alignItems="center"
                  gap="4"
                >
                  <Strong>{question}</Strong>
                  <Icon
                    name={open === index ? 'chevron-up' : 'chevron-down'}
                    textColor="grey"
                  />
                </Flex>
              }
            >
              <Paragraph p="4">{answer}</Paragraph>
            </Collapse>
          ))}
        </Collapses>
      </Column>
    </Columns>
  );
}

/** A Box on primary's soft shade, with an icon tile: who to ask. */
export function AskUs({
  icon,
  title,
  children,
}: {
  icon: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <Box
      shadow="shadowless"
      bgColor="primary"
      backgroundColorShade="soft"
      display="flex"
      alignItems="flex-start"
      gap="3"
    >
      <Box shadow="shadowless" p="2" mb="0" display="inline-flex">
        <Icon
          name={icon}
          size="medium"
          textSize="4"
          textColor="primary"
          colorShade="on-scheme"
        />
      </Box>
      <Block mb="0">
        <Strong display="block">{title}</Strong>
        {children}
      </Block>
    </Box>
  );
}
