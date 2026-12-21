import { Notification, Span } from '@allxsmith/bestax-bulma';

const COLORS = [
  'primary',
  'link',
  'success',
  'danger',
  'warning',
  'info',
] as const;

/**
 * An episode's tile: its number on one of Bulma's colors, the same one
 * every time. A Notification gives each color the text that reads on it.
 */
export function EpisodeTile({
  n,
  size = 'medium',
}: {
  n: number;
  size?: 'small' | 'medium' | 'large';
}) {
  const pad = size === 'small' ? '2' : size === 'medium' ? '4' : '5';
  return (
    <Notification
      color={COLORS[n % COLORS.length]}
      display="inline-block"
      textAlign="centered"
      textWeight="bold"
      mb="0"
      px={pad}
      py={size === 'small' ? '1' : pad}
      aria-hidden="true"
    >
      <Span display="block" textSize="7">
        EP
      </Span>
      <Span
        display="block"
        textSize={size === 'small' ? '5' : size === 'medium' ? '3' : '1'}
      >
        {String(n).padStart(2, '0')}
      </Span>
    </Notification>
  );
}
