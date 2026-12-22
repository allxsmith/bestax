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

/** A small label over a heading, in primary's shade for text. */
export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <Paragraph
      textSize="7"
      textWeight="semibold"
      textTransform="uppercase"
      textColor="primary"
      colorShade="on-scheme"
      mb="3"
    >
      {children}
    </Paragraph>
  );
}

/** A page's heading, at the display size index.css sets. */
export function PageTitle({ children }: { children: ReactNode }) {
  return (
    <Title as="h1" className="is-display-2" textWeight="bold" mb="0">
      {children}
    </Title>
  );
}

/** The larger paragraph a page or a section opens with. */
export function Lead({
  children,
  ...rest
}: { children: ReactNode } & Pick<
  ComponentProps<typeof Paragraph>,
  'mt' | 'mb' | 'textAlign'
>) {
  return (
    <Paragraph textSize="5" {...rest}>
      {children}
    </Paragraph>
  );
}

/** A section's heading: Bulma's largest size, two steps down on a phone. */
export function SectionTitle({
  id,
  as = 'h2',
  children,
}: {
  id?: string;
  /** `h1` where it is the page's own heading. */
  as?: 'h1' | 'h2';
  children: ReactNode;
}) {
  return (
    <Title
      as={as}
      id={id}
      textSize="1"
      textSizeMobile="3"
      textWeight="bold"
      mb="0"
    >
      {children}
    </Title>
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
      mb="6"
    >
      <Block mb="0">
        <Eyebrow>{eyebrow}</Eyebrow>
        <SectionTitle>{title}</SectionTitle>
      </Block>
      {link && (
        <Link
          as={RouterLink}
          to={link.to}
          textWeight="semibold"
          textColor="primary"
          colorShade="on-scheme"
        >
          {link.label} <Icon name="arrow-right" />
        </Link>
      )}
    </Flex>
  );
}
