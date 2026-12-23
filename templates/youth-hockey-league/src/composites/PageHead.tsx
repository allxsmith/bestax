import type { ReactNode } from 'react';
import { Block, Flex, Paragraph, Title } from '@allxsmith/bestax-bulma';
import { Eyebrow } from '../blocks/marketing-kit';

/**
 * The head a page opens with: an eyebrow, the page's `h1`, a line under it,
 * and the page's filters at the other end, under the words on a phone.
 */
export function PageHead({
  eyebrow,
  icon,
  title,
  text,
  actions,
}: {
  eyebrow?: ReactNode;
  icon?: string;
  title: ReactNode;
  text?: ReactNode;
  actions?: ReactNode;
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
        {eyebrow && <Eyebrow icon={icon}>{eyebrow}</Eyebrow>}
        <Title as="h1" textSize="2" mt="3" mb="0">
          {title}
        </Title>
        {text && (
          <Paragraph textSize="5" mt="2">
            {text}
          </Paragraph>
        )}
      </Block>
      {actions && (
        <Flex alignItems="flex-end" flexWrap="wrap" gap="3">
          {actions}
        </Flex>
      )}
    </Flex>
  );
}

/** The head of a section of the home page: an eyebrow, an `h2`, and a link at the other end. */
export function SectionTitle({
  eyebrow,
  icon,
  title,
  id,
  action,
}: {
  eyebrow?: ReactNode;
  icon?: string;
  title: ReactNode;
  id?: string;
  action?: ReactNode;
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
        {eyebrow && <Eyebrow icon={icon}>{eyebrow}</Eyebrow>}
        <Title as="h2" id={id} textSize="3" mt="3" mb="0">
          {title}
        </Title>
      </Block>
      {action}
    </Flex>
  );
}
