// A box with a heading: the card every panel of a dashboard sits in. An icon,
// a title and a short note on the left, the panel's own controls on the
// right, and the content under them, padded, or flush for a table.
import type { ComponentProps, ReactNode } from 'react';
import {
  Block,
  Box,
  Flex,
  Icon,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';

export interface SectionBoxProps extends Omit<
  ComponentProps<typeof Box>,
  'title' | 'children'
> {
  /** The title, a heading at `level`. */
  title?: ReactNode;
  /** A Font Awesome name for the icon before the title. */
  icon?: string;
  /** One short line under the title. */
  note?: ReactNode;
  /** Controls at the end of the heading: a range, a button, a tag. */
  actions?: ReactNode;
  /** The heading's level, under the page's own `h1`. */
  level?: 'h2' | 'h3';
  /** Content that runs to the box's edges, such as a table. */
  flush?: boolean;
  children?: ReactNode;
}

export function SectionBox({
  title,
  icon,
  note,
  actions,
  level = 'h2',
  flush = false,
  children,
  ...box
}: SectionBoxProps) {
  const heading =
    title !== undefined ||
    actions !== undefined ||
    icon !== undefined ||
    note !== undefined;
  return (
    <Box p="0" mb="0" {...box}>
      {heading && (
        <Flex
          justifyContent="space-between"
          alignItems="flex-start"
          flexWrap="wrap"
          gap="2"
          px="5"
          pt="4"
          pb="3"
        >
          <Flex alignItems="flex-start" gap="2" flexGrow="1">
            {icon && <Icon name={icon} textColor="grey" />}
            <Block mb="0">
              {title !== undefined && (
                // A Title's size sets its heading level, so the size comes from the
                // text-size helper and the level from `level`.
                <Title as={level} textSize="6" mb="0">
                  {title}
                </Title>
              )}
              {note && (
                <Paragraph textSize="7" textColor="grey">
                  {note}
                </Paragraph>
              )}
            </Block>
          </Flex>
          {actions && (
            <Flex alignItems="center" gap="2" flexWrap="wrap">
              {actions}
            </Flex>
          )}
        </Flex>
      )}
      {flush ? (
        children
      ) : (
        <Block px="5" pb="5" pt={heading ? '0' : '5'}>
          {children}
        </Block>
      )}
    </Box>
  );
}
