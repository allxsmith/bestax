import type { ReactNode } from 'react';
import { Flex, Paragraph, Strong } from '@allxsmith/bestax-bulma';
import { ToneTile } from './Tones';

/** An icon on a small green tile beside a bold line and a plain one. */
export function IconRow({
  icon,
  title,
  text,
}: {
  icon: string;
  title?: ReactNode;
  text?: ReactNode;
}) {
  return (
    <Flex gap="1.5" alignItems={title && text ? 'flex-start' : 'center'}>
      <ToneTile name={icon} small />
      <div className="grove-break">
        {title && <Strong display="block">{title}</Strong>}
        {text && <Paragraph>{text}</Paragraph>}
      </div>
    </Flex>
  );
}
