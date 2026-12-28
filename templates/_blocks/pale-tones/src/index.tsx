import type { CSSProperties } from 'react';
import {
  Notification,
  Tag,
  type NotificationProps,
  type TagProps,
} from '@allxsmith/bestax-bulma';

/** The colors a pale tag or notice comes in. */
export type PaleColor =
  'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';

/**
 * A background and text lightness that are `isLight`'s on a light page and a
 * dark tint's on a dark one. Bulma's variables for the page turn over with
 * the color scheme and `isLight`'s don't, so each `max()` takes `isLight`'s
 * side while the page is light. The color's hue stays Bulma's own.
 */
const tones = (
  part: 'tag' | 'notification',
  color: PaleColor | undefined,
  lightest: boolean
) =>
  ({
    [`--bulma-${part}-background-l`]: lightest
      ? 'max(var(--bulma-soft-l), var(--bulma-scheme-main-l) - 4%)'
      : 'var(--bulma-soft-l)',
    [`--bulma-${part}-color-l`]: `max(var(--bulma-${color ? `${color}-` : ''}light-invert-l), 100% - var(--bulma-scheme-main-l))`,
  }) as CSSProperties;

export interface PaleTagProps extends Omit<TagProps, 'color' | 'isLight'> {
  /** The tint. Without one the tag is Bulma's light grey. */
  color?: PaleColor;
}

/** A Tag that looks as `isLight` does on a light page, and is a dark tint on a dark one. */
export function PaleTag({ color, style, ...props }: PaleTagProps) {
  return (
    <Tag
      color={color}
      isLight
      style={{ ...tones('tag', color, true), ...style }}
      {...props}
    />
  );
}

export interface PaleNoticeProps extends Omit<
  NotificationProps,
  'color' | 'isLight'
> {
  /** The tint. Without one the notice is Bulma's light grey. */
  color?: PaleColor;
}

/** A Notification that looks as `isLight` does on a light page, and is a dark tint on a dark one. */
export function PaleNotice({ color, style, ...props }: PaleNoticeProps) {
  return (
    <Notification
      color={color}
      isLight
      style={{ ...tones('notification', color, !color), ...style }}
      {...props}
    />
  );
}
