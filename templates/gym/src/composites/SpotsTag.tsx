import { Tag } from '@allxsmith/bestax-bulma';
import { countOf, type Spot } from '../spots';
import type { Session } from '../week';
import { ToneTag } from './ToneTag';

/** The most spots left that still count as few. */
const FEW = 3;

/** The room left in a class: plain, warning when few are left, danger when full, or your own spot. */
export function SpotsTag({ session, spot }: { session: Session; spot?: Spot }) {
  const { left, waiting } = countOf(session, spot);
  if (spot)
    return (
      <ToneTag tone="success" icon="check" isRounded>
        {spot === 'booked' ? 'You’re in' : 'Waiting'}
      </ToneTag>
    );
  if (left === 0)
    return (
      <ToneTag tone="danger" isRounded>
        {waiting ? `Full, ${waiting} waiting` : 'Full'}
      </ToneTag>
    );
  if (left <= FEW)
    return (
      <ToneTag tone="warning" isRounded>
        {left} left
      </ToneTag>
    );
  return <Tag isRounded>{left} open</Tag>;
}
