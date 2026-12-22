import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import { Block, Flex, Icon, Link, Paragraph } from '@allxsmith/bestax-bulma';
import { DisplayTitle } from './DisplayTitle';

/** A section's heading, with a line under it and a way to more at the end. */
export function SectionTitle({
  children,
  text,
  more,
}: {
  children: ReactNode;
  text?: string;
  more?: { label: string; to: string };
}) {
  return (
    <Flex
      justifyContent="space-between"
      alignItems="flex-end"
      flexWrap="wrap"
      gap="3"
      mb="5"
    >
      <Block mb="0">
        <DisplayTitle as="h2" textSize="2" mb="0">
          {children}
        </DisplayTitle>
        {text && <Paragraph mt="2">{text}</Paragraph>}
      </Block>
      {more && (
        <Link
          as={RouterLink}
          to={more.to}
          textWeight="medium"
          textColor="primary"
          colorShade="on-scheme"
        >
          {more.label} <Icon name="arrow-right" size="small" />
        </Link>
      )}
    </Flex>
  );
}
