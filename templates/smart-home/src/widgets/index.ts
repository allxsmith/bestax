import type { StartTile } from '../blocks/widget-board';
import { batteries } from './batteries';
import { beforeBed } from './beforeBed';
import { binDay } from './binDay';
import { camera } from './camera';
import { gardenTap } from './gardenTap';
import { heat } from './heat';
import { houseClock } from './houseClock';
import { keys } from './keys';
import { lamps } from './lamps';
import { lock } from './lock';
import { note } from './note';
import { power } from './power';
import { upNext } from './upNext';
import { washing } from './washing';

/** Every widget a board can hold. Add yours here, and it's in the picker. */
export const widgets = [
  lamps,
  heat,
  washing,
  beforeBed,
  camera,
  upNext,
  power,
  lock,
  binDay,
  gardenTap,
  keys,
  batteries,
  houseClock,
  note,
];

/** The board a house starts with. */
export const start: StartTile[] = [
  { widget: 'lamps' },
  { widget: 'heat' },
  { widget: 'washing' },
  { widget: 'before-bed' },
  { widget: 'camera' },
  { widget: 'up-next' },
  { widget: 'power' },
  { widget: 'lock' },
  { widget: 'bin-day' },
];
