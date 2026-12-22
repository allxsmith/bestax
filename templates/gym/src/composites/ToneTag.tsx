import type { ReactNode } from 'react';
import { Icon, Span, Tag } from '@allxsmith/bestax-bulma';
import { TYPES } from '../content';
import type { ColorName, TypeKey } from '../types';

/**
 * A Tag on a color's soft shade with its words in the bold shade
 * that reads on it, in light and dark.
 */
export function ToneTag({
  tone,
  icon,
  isRounded,
  children,
}: {
  tone: ColorName;
  icon?: string;
  isRounded?: boolean;
  children: ReactNode;
}) {
  return (
    <Tag
      isRounded={isRounded}
      backgroundColor={tone}
      backgroundColorShade="soft"
    >
      {icon && (
        <Icon name={icon} size="small" textColor={tone} colorShade="bold" />
      )}
      <Span textColor={tone} colorShade="bold" textWeight="semibold">
        {children}
      </Span>
    </Tag>
  );
}

/** A class's type, in the type's color with its icon. */
export function TypeTag({ type }: { type: TypeKey }) {
  const { color, icon, name } = TYPES[type];
  return (
    <ToneTag tone={color} icon={icon} isRounded>
      {name}
    </ToneTag>
  );
}

/** The formats' names, each a Tag in its type's color. */
export function FormatTags({
  names,
  type,
}: {
  names: string[];
  type: (name: string) => TypeKey;
}) {
  return names.map(name => (
    <ToneTag key={name} tone={TYPES[type(name)].color}>
      {name}
    </ToneTag>
  ));
}
