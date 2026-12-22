import type { ReactNode } from 'react';
import { Icon, Span, Tag } from '@allxsmith/bestax-bulma';
import type { Tone } from '../types';

/**
 * A color's soft shade with the bold one on it, which read together in light
 * and dark: a program's tile, its panel and its tag.
 */
export const softly = (tone: Tone) =>
  ({
    bgColor: tone,
    backgroundColorShade: 'soft',
    textColor: tone,
    colorShade: 'bold',
  }) as const;

/** An icon on a soft tile of any tone. */
export function ToneTile({
  name,
  tone = 'success',
  small,
  round,
}: {
  name: string;
  tone?: Tone;
  small?: boolean;
  round?: boolean;
}) {
  return (
    <Icon
      name={name}
      size={small ? 'medium' : 'large'}
      textSize={small ? '6' : '4'}
      radius={round ? 'rounded' : 'large'}
      flexShrink="0"
      {...softly(tone)}
    />
  );
}

/** A rounded Tag on a soft tone, with an icon. */
export function ToneTag({
  tone = 'success',
  icon,
  children,
}: {
  tone?: Tone;
  icon?: string;
  children: ReactNode;
}) {
  return (
    <Tag isRounded backgroundColor={tone} backgroundColorShade="soft">
      <Span textColor={tone} colorShade="bold" textWeight="semibold">
        {icon && <Icon name={icon} size="small" mr="1" />}
        {children}
      </Span>
    </Tag>
  );
}
