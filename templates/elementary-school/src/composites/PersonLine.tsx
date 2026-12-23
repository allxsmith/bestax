import type { ReactNode } from 'react';
import {
  Avatar,
  Block,
  Flex,
  Icon,
  IconButton,
  Paragraph,
  Strong,
} from '@allxsmith/bestax-bulma';
import { bareName, emailOf } from '../content';

/** One of the staff on a line: initials, name, what they do, and an email button. */
export function PersonLine({
  name,
  line,
  email = true,
}: {
  name: string;
  line: ReactNode;
  email?: boolean;
}) {
  return (
    <Flex alignItems="center" gap="2">
      <Avatar name={bareName(name)} alt="" size="48x48" color="primary" />
      <Block mb="0" flexGrow="1">
        <Strong display="block">{name}</Strong>
        <Paragraph textSize="7">{line}</Paragraph>
      </Block>
      {email && <EmailButton name={name} />}
    </Flex>
  );
}

export function EmailButton({ name }: { name: string }) {
  return (
    <IconButton
      as="a"
      href={`mailto:${emailOf(name)}`}
      color="ghost"
      aria-label={`Email ${name}`}
      icon={<Icon name="envelope" />}
    />
  );
}
