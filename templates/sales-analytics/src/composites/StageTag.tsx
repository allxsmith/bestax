// A deal's stage as a tag, tinted by how far along it is.
import { PaleTag } from '../blocks/pale-tones';
import type { Stage } from '../api';

const COLOR: Record<
  Stage,
  'info' | 'link' | 'warning' | 'success' | 'danger' | undefined
> = {
  Qualified: undefined,
  Demo: 'info',
  Proposal: 'link',
  Negotiation: 'warning',
  Won: 'success',
  Lost: 'danger',
};

export function StageTag({ stage }: { stage: Stage }) {
  return (
    <PaleTag color={COLOR[stage]} isRounded>
      {stage}
    </PaleTag>
  );
}
