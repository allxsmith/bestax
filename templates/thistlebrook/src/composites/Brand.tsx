import { BrandMark } from '../blocks/fintech-kit';

/** Thistlebrook's mark: a leaf on the primary tile, and its name. */
export function Brand({ tag }: { tag?: string }) {
  return <BrandMark icon="leaf" name="Thistlebrook" tag={tag} />;
}
