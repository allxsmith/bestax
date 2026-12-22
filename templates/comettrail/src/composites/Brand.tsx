import { BrandMark } from '../blocks/fintech-kit';

/** Comettrail's mark: a comet on the primary tile, and its name. */
export function Brand() {
  return <BrandMark icon="meteor" name="Comettrail" />;
}

/** The app header's: a tag after the name, and only the mark on a phone. */
export function AppBrand() {
  return <BrandMark icon="meteor" name="Comettrail" tag="Exchange" compact />;
}
