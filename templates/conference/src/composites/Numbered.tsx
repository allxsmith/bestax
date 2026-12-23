import type { ReactNode } from 'react';
import {
  Block,
  Box,
  Flex,
  Paragraph,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';

/** A numbered step of a form in a box: its number, a heading and a line. */
export function Numbered({
  number,
  title,
  text,
  children,
}: {
  number: number;
  title: string;
  text?: string;
  children: ReactNode;
}) {
  return (
    <Box>
      <Flex gap="3" alignItems="flex-start" mb="5">
        <Tag color="primary" isRounded size="medium" aria-hidden>
          {number}
        </Tag>
        <Block mb="0">
          <Title as="h2" textSize="5" textWeight="semibold" mb="1">
            {title}
          </Title>
          {text && <Paragraph textSize="7">{text}</Paragraph>}
        </Block>
      </Flex>
      {children}
    </Box>
  );
}
