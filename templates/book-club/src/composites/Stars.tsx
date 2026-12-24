import { Icon, Span } from '@allxsmith/bestax-bulma';

/**
 * A rating out of five as stars, to read and not to set: whole, half and
 * empty. Rate is the control that sets one, and has no read-only state.
 */
export function Stars({ value, size }: { value: number; size?: 'small' }) {
  return (
    <Span
      role="img"
      aria-label={`Rated ${value.toFixed(1)} out of 5`}
      display="inline-flex"
      textColor="warning"
      textSize={size ? '7' : undefined}
    >
      {[1, 2, 3, 4, 5].map(star =>
        value >= star - 0.25 ? (
          <Icon key={star} name="star" size={size} />
        ) : value >= star - 0.75 ? (
          <Icon key={star} name="star-half-stroke" size={size} />
        ) : (
          <Icon key={star} name="star" variant="regular" size={size} />
        )
      )}
    </Span>
  );
}
