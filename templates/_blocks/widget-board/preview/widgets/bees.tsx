import { lazy } from 'react';
import { defineWidget } from '../blocks/widget-board';

/** Its component loads when it's first shown, and the tile shows its place. */
export const bees = defineWidget({
  id: 'bees',
  name: 'Bees',
  about: 'How busy the hive is.',
  icon: 'jar',
  sizes: ['small', 'wide'],
  component: lazy(() => import('./BeeCount')),
});
