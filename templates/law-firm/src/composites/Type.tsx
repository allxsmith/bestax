import type { ComponentProps, ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Block,
  Flex,
  Icon,
  Link,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';

/**
 * A small label over a heading, in the firm's gold: warning itself on the
 * navy bands, and its bold shade for text on the page.
 */
export function Eyebrow({
  children,
  onDark,
}: {
  children: ReactNode;
  onDark?: boolean;
}) {
  return (
    <Paragraph
      textSize="7"
      textWeight="semibold"
      textTransform="uppercase"
      textColor="warning"
      colorShade={onDark ? undefined : 'bold'}
      mb="3"
    >
      {children}
    </Paragraph>
  );
}

/** The larger paragraph a page or a section opens with. */
export function Lead({
  children,
  onDark,
  ...rest
}: { children: ReactNode; onDark?: boolean } & Pick<
  ComponentProps<typeof Paragraph>,
  'mt' | 'mb'
>) {
  return (
    <Paragraph
      textSize="5"
      {...(onDark && { textColor: 'primary', colorShade: '90' })}
      {...rest}
    >
      {children}
    </Paragraph>
  );
}

/** A link in primary's shade for text, with an arrow after it. */
export function ArrowLink({
  to,
  children,
}: {
  to: string;
  children: ReactNode;
}) {
  return (
    <Link
      as={RouterLink}
      to={to}
      textWeight="semibold"
      textColor="primary"
      colorShade="on-scheme"
    >
      {children} <Icon name="arrow-right" />
    </Link>
  );
}

/** A section's head: an eyebrow and a heading, with a link at the far end. */
export function HeadRow({
  eyebrow,
  title,
  link,
}: {
  eyebrow: string;
  title: string;
  link?: { label: string; to: string };
}) {
  return (
    <Flex
      justifyContent="space-between"
      alignItems="flex-end"
      flexWrap="wrap"
      gap="4"
      mb="5"
    >
      <Block mb="0">
        <Eyebrow>{eyebrow}</Eyebrow>
        <Title as="h2" textSize="2" textSizeMobile="3" mb="0">
          {title}
        </Title>
      </Block>
      {link && <ArrowLink to={link.to}>{link.label}</ArrowLink>}
    </Flex>
  );
}
