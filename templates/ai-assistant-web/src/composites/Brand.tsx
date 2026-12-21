import { Link } from 'react-router';
import { Flex, Strong } from '@allxsmith/bestax-bulma';

/**
 * The pebble: a flat skimming stone, a little heavier at the back, with a
 * sheen. It takes the text's color, so it reads on any ground, and it is
 * the mark that moves while Skimstone thinks.
 */
export function Pebble({ size = 20 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
      <path
        d="M3.6 17.6C3.2 11.9 9 7.6 16.4 7.1c7.1-.5 12.3 2.9 12.1 8.2-.2 5.9-5.8 9.6-12.9 9.8-7 .2-11.7-2.6-12-7.5z"
        fill="currentColor"
      />
      <path
        d="M9.4 12.6c2-1.7 5-2.6 8.3-2.6"
        stroke="var(--bulma-scheme-main)"
        strokeOpacity="0.55"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

/**
 * Skimstone's mark: the pebble skimming over two ripples, on a rounded tile
 * of the primary color. Drawn for this template.
 */
export function Mark({ size = 32, label }: { size?: number; label?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      // Named when it stands for the brand by itself, and hidden beside the name.
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{ flexShrink: 0 }}
    >
      <rect width="32" height="32" rx="7" fill="var(--bulma-primary)" />
      <path
        d="M7.4 14.4c-.3-3.6 3.3-6.3 7.9-6.6 4.4-.3 7.7 1.8 7.6 5.1-.1 3.7-3.6 6-8.1 6.1-4.4.1-7.2-1.6-7.4-4.6z"
        fill="var(--bulma-primary-invert)"
        transform="rotate(-8 15 13)"
      />
      <path
        d="M6 23.2c2.6-1.6 5.4-1.6 8 0s5.4 1.6 8 0"
        stroke="var(--bulma-primary-invert)"
        strokeOpacity="0.75"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M18.5 26.6c1.8-1 3.8-1 5.6 0"
        stroke="var(--bulma-primary-invert)"
        strokeOpacity="0.45"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

/**
 * The mark and the name, side by side. `compact` leaves the name off on a
 * phone, where the app's header needs the room for the chat's title.
 */
export function Brand({
  size = 32,
  compact,
}: {
  size?: number;
  compact?: boolean;
}) {
  return (
    <Flex alignItems="center" gap="2">
      <Mark size={size} label={compact ? 'Skimstone' : undefined} />
      <Strong
        textSize="5"
        textWeight="bold"
        displayMobile={compact ? 'none' : undefined}
        aria-hidden={compact ? true : undefined}
      >
        Skimstone
      </Strong>
    </Flex>
  );
}

/** The brand as a link home, for a page with no navbar of its own. */
export function BrandLink({
  to = '/',
  compact,
}: {
  to?: string;
  compact?: boolean;
}) {
  return (
    // The name keeps the text's own color, where a link would tint it.
    <Link
      to={to}
      aria-label="Skimstone, home"
      style={{ color: 'var(--bulma-text-strong)' }}
    >
      <Brand compact={compact} />
    </Link>
  );
}
