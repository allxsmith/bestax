import type { StartTile } from '../blocks/widget-board';
import { bees } from './bees';
import { frost } from './frost';
import { jobs } from './jobs';
import { note } from './note';
import { rain } from './rain';
import { watering } from './watering';

export const widgets = [watering, rain, note, jobs, frost, bees];

export const start: StartTile[] = [
  { widget: 'watering' },
  { widget: 'rain' },
  { widget: 'note' },
  { widget: 'jobs' },
  { widget: 'frost' },
  { widget: 'bees' },
  { widget: 'watering', size: 'small', settings: { bed: 'herbs' } },
];
