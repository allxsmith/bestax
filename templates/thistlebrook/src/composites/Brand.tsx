import { BrandMark } from '../blocks/fintech-kit';

/**
 * Thistlebrook's mark: a leaf on the primary tile, and its name, which
 * `compact` leaves out on a phone.
 */
export function Brand({ compact }: { compact?: boolean }) {
  return <BrandMark icon="leaf" name="Thistlebrook" compact={compact} />;
}

/** The app header's: a tag after the name, and only the mark on a phone. */
export function AppBrand() {
  return <BrandMark icon="leaf" name="Thistlebrook" tag="Bank" compact />;
}
