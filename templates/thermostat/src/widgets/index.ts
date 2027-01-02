import type { StartTile } from '../blocks/widget-board';
import { aRoom } from './aRoom';
import { coldestHour } from './coldestHour';
import { damp } from './damp';
import { everyHour } from './everyHour';
import { filter } from './filter';
import { heatHours } from './heatHours';
import { outside } from './outside';
import { service } from './service';
import { theRoll } from './theRoll';
import { thisMonth } from './thisMonth';
import { twoRooms } from './twoRooms';
import { upNext } from './upNext';

/** Every card a board can hold. Add yours here, and it's in the picker. */
export const widgets = [
  aRoom,
  twoRooms,
  everyHour,
  coldestHour,
  service,
  theRoll,
  heatHours,
  upNext,
  filter,
  thisMonth,
  outside,
  damp,
];

/** The cards a house starts with. */
export const start: StartTile[] = [
  { widget: 'heat-hours' },
  { widget: 'up-next' },
  { widget: 'filter' },
  { widget: 'this-month' },
  { widget: 'outside' },
  { widget: 'damp' },
];
