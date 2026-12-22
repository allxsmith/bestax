import type { ReactNode } from 'react';
import { Flex, Paragraph, Strong } from '@allxsmith/bestax-bulma';
import { ToneTile, type Tone } from './ToneTile';

/** An icon's tile, a bold line and a small one under it. */
export function IconLine({
  icon,
  title,
  tone,
  children,
}: {
  icon: string;
  title: ReactNode;
  tone?: Tone;
  children: ReactNode;
}) {
  return (
    <Flex gap="2" alignItems="center">
      <ToneTile name={icon} tone={tone} />
      <div>
        <Strong display="block">{title}</Strong>
        <Paragraph textSize="7">{children}</Paragraph>
      </div>
    </Flex>
  );
}
