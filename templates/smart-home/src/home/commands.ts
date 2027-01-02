/** What the app's own controls send, and the words they leave in the history. */
import type { Change, Home, Reason } from '../hub';
import type { HappeningKind } from '../hub';
import { ofType, roomOf } from './read';

export const byCasey = (kind: HappeningKind, title: string): Reason => ({
  kind,
  title,
  because: 'Casey, in the app.',
});

/** A room's lamps, all to one level. Nothing at 0. */
export const lampsTo = (home: Home, roomId: string, level: number): Change[] =>
  ofType(home, 'lamp', roomId).map(({ id }) => ({
    deviceId: id,
    set: level ? { on: true, level } : { on: false },
  }));

/** "Kitchen", or "Otto’s", which already belongs to somebody. */
const owner = (home: Home, roomId: string) =>
  (roomOf(home, roomId)?.name ?? '').replace('’s room', '’s');

export const lampsName = (home: Home, roomId: string) => {
  const many = ofType(home, 'lamp', roomId).length > 1;
  return `${owner(home, roomId)} ${many ? 'lamps' : 'lamp'}`;
};

export const lampsReason = (home: Home, roomId: string, level: number) =>
  byCasey(
    'lamp',
    `${lampsName(home, roomId)} ${level ? `to ${level}%` : 'off'}`
  );
