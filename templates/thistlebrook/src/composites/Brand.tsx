import { BrandMark } from '../blocks/fintech-kit';

/** Thistlebrook's mark: a leaf on the primary tile, and its name. */
export function Brand() {
  return <BrandMark icon="leaf" name="Thistlebrook" />;
}

/** The app header's: a tag after the name, and only the mark on a phone. */
export function AppBrand() {
  return <BrandMark icon="leaf" name="Thistlebrook" tag="Bank" compact />;
}
