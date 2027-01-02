import { Tag } from '@allxsmith/bestax-bulma';
import type { Stage } from '../board';
import { STAGE_NAMES } from '../reading';

/** Where something stands, in its own color. */
export const StageTag = ({ stage }: { stage: Stage }) => (
  <Tag isRounded className={`stage is-${stage}`}>
    {STAGE_NAMES[stage]}
  </Tag>
);
