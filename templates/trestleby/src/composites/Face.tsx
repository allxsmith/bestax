import { initials } from '../bakehouse';

/**
 * Somebody's initials on a plate, never a photo. It's only drawn: whoever it
 * is, and how long they've waited, is always beside it in words.
 */
export function Face({
  name,
  look = 'in',
  size = 'medium',
}: {
  name: string;
  /** In, away or not here yet, waiting for us, or waiting past the promise. */
  look?: 'in' | 'soft' | 'waiting' | 'late';
  size?: 'small' | 'medium' | 'large';
}) {
  return (
    <span className={`face is-${look} is-${size}`} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
