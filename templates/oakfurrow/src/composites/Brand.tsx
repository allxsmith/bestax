import { BrandMark } from '../blocks/fintech-kit';

/** Oakfurrow's mark: a seedling on the primary tile, and its name. */
export function Brand() {
  return <BrandMark icon="seedling" name="Oakfurrow" />;
}

/** The app header's: a tag after the name, and only the mark on a phone. */
export function AppBrand() {
  return <BrandMark icon="seedling" name="Oakfurrow" tag="Invest" compact />;
}
