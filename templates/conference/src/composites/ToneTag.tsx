import type { ReactNode } from 'react';
import { Icon, Span, Tag } from '@allxsmith/bestax-bulma';
import { TRACKS, type Tone, type TrackId } from '../content';

/**
 * A Tag on a color's soft shade with its words in the color's on-scheme
 * shade, so it reads in light and dark. `dark` is a plain dark Tag.
 */
export function ToneTag({
  tone,
  icon,
  isRounded,
  children,
}: {
  tone: Tone | 'dark';
  icon?: string;
  isRounded?: boolean;
  children: ReactNode;
}) {
  if (tone === 'dark')
    return (
      <Tag color="dark" isRounded={isRounded}>
        {icon && <Icon name={icon} size="small" />}
        <span>{children}</span>
      </Tag>
    );
  return (
    <Tag
      isRounded={isRounded}
      backgroundColor={tone}
      backgroundColorShade="soft"
    >
      {icon && (
        <Icon
          name={icon}
          size="small"
          textColor={tone}
          colorShade="on-scheme"
        />
      )}
      <Span textColor={tone} colorShade="on-scheme">
        {children}
      </Span>
    </Tag>
  );
}

/** A talk's track, in the track's color with its icon. */
export function TrackTag({ track }: { track: TrackId }) {
  const { tone, icon, label } = TRACKS[track];
  return (
    <ToneTag tone={tone} icon={icon}>
      {label}
    </ToneTag>
  );
}
