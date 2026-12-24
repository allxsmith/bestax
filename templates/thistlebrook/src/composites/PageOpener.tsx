// How the bank's plain public pages open: an eyebrow, the page's heading and
// a line or two, with buttons when the page has something to do at once.
import type { ReactNode } from 'react';
import { Block, Flex, Paragraph, Title } from '@allxsmith/bestax-bulma';
import { SoftTag } from '../blocks/marketing-kit';

export function PageOpener({
  icon,
  eyebrow,
  title,
  text,
  tag,
  children,
}: {
  icon: string;
  eyebrow: string;
  title: string;
  text: string;
  /** Beside the eyebrow: a tag that says the rates are the demo's. */
  tag?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Block mb="5">
      <Flex gap="2" mb="3" flexWrap="wrap">
        <SoftTag icon={icon} isRounded>
          {eyebrow}
        </SoftTag>
        {tag}
      </Flex>
      <Title as="h1" textSize="1" textSizeMobile="2">
        {title}
      </Title>
      {/* A line of reading, not the width of the page. */}
      <Paragraph textSize="5" textColor="grey" style={{ maxWidth: '40rem' }}>
        {text}
      </Paragraph>
      {children && <Block mt="5">{children}</Block>}
    </Block>
  );
}
