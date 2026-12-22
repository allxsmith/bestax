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
  CopyButton,
  Flex,
  Group,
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
  /**
   * The section's head, on the left from the desktop up. Left out, the
   * questions take the whole width, for a page that lays them out itself.
   */
  head?: ReactNode;
  /**
   * Who to ask about what the list doesn't answer: under the head, or under
   * the questions when there is no head.
   */
  aside?: ReactNode;
}) {
  const [open, setOpen] = useState<number | null>(0);
  const list = (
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
  );
  if (!head)
    return (
      <>
        {list}
        {aside}
      </>
    );
  return (
    <Columns isDesktop gap="6">
      <Column size="5">
        {head}
        {aside}
      </Column>
      <Column>{list}</Column>
    </Columns>
  );
}

/**
 * A Box on primary's soft shade, with an icon tile: who to ask. From a
 * tablet up the tile sits beside the words; on a phone it sits above them,
 * so the words have the box's whole width. Lines wrap inside the box rather
 * than widening it, and a word too long for it, such as an address, breaks.
 * An `email` sits under the words, with a button that copies it.
 */
export function AskUs({
  icon,
  title,
  children,
  email,
  copyLabel = 'Copy the address',
}: {
  icon: string;
  title: string;
  children: ReactNode;
  /** The address to write to, drawn under the words with a copy button. */
  email?: string;
  /** The copy button's name, since it shows only an icon. */
  copyLabel?: string;
}) {
  return (
    <Box shadow="shadowless" bgColor="primary" backgroundColorShade="soft">
      <Group
        breakpoint="tablet"
        alignItems="flex-start"
        flexWrap="nowrap"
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
        {/*
          overflow-wrap lets a word wider than the box, such as an address,
          break, so the words shrink beside the tile rather than push past
          the box; no helper sets it.
        */}
        <Block mb="0" style={{ overflowWrap: 'anywhere' }}>
          <Strong display="block">{title}</Strong>
          {children}
          {email && (
            <Flex alignItems="center" flexWrap="wrap" gap="2" mt="2">
              <Strong textColor="primary" colorShade="on-scheme">
                {email}
              </Strong>
              <CopyButton
                value={email}
                showLabel={false}
                size="small"
                labels={{ copy: copyLabel }}
              />
            </Flex>
          )}
        </Block>
      </Group>
    </Box>
  );
}
