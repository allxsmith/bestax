import { Flex, Span, Title } from '@allxsmith/bestax-bulma';
import { SALON } from '../data/salon';

/**
 * The salon's mark: a fern frond in a circle of the primary color. Drawn
 * here, in Bulma's variables, so it follows the theme.
 */
export function FernMark({ size = 40 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 40 40"
      width={size}
      height={size}
      fill="none"
      stroke="var(--bulma-primary-invert)"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
      style={{ flexShrink: 0 }}
    >
      <circle
        cx="20"
        cy="20"
        r="20"
        fill="var(--bulma-primary)"
        stroke="none"
      />
      <path d="M20 31c0-9 .6-14.5 5-21" />
      <path d="M20.2 25.5c-3.2-.2-5.7-1.9-7.2-4.6M20.7 20.8c-2.9-.5-4.7-2.2-5.7-4.7M21.9 16.3c-1.9-.8-3.1-2.3-3.5-4.3M20.2 25.5c2.9.2 5.4-.8 7.3-3M20.8 20.6c2.4.1 4.5-.8 6-2.8" />
    </svg>
  );
}

/** The mark and the salon's name. `compact` leaves out the line under it. */
export function Brand({
  compact,
  size = 40,
}: {
  compact?: boolean;
  size?: number;
}) {
  return (
    <Flex alignItems="center" gap={compact ? '2' : '3'}>
      <FernMark size={size} />
      <span>
        <Title
          as="p"
          textSize="4"
          textSizeMobile={compact ? '5' : '4'}
          display="block"
          mb="0"
        >
          {SALON.name}
        </Title>
        {!compact && (
          <Span
            display="block"
            visibilityMobile="hidden"
            textSize="7"
            textColor="grey"
          >
            Salon and day spa
          </Span>
        )}
      </span>
    </Flex>
  );
}
