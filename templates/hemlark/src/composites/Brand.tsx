import { Span } from '@allxsmith/bestax-bulma';
import { SHOP } from '../data/store';

/** Hemlark's name in its display face, which is the whole of its mark. */
export function Brand() {
  return (
    <Span className="is-display brand" textColor="text-strong">
      {SHOP.name}
    </Span>
  );
}
