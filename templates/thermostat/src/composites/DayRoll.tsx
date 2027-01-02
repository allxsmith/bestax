import { Skeleton } from '@allxsmith/bestax-bulma';
import { useHouse, useReadings } from '../data/house';
import { useWords } from '../data/words';
import type { Room } from '../stat';
import { settingAt } from '../stat/plan';
import { HOUR, justBefore } from '../stat/time';
import { Roll, type RollMark } from './Roll';

/** Some hours of one day on the roll, and the rest of it as it's planned. */
export function DayRoll({
  room,
  from,
  to,
  height,
  marks,
}: {
  room: Room;
  from: Date;
  to: Date;
  height: number;
  marks?: readonly RollMark[];
}) {
  const { house, now } = useHouse();
  const { hour, hourFormat } = useWords();
  const isNow = from <= now && now < to;
  const readings = useReadings(room.id, from, isNow ? now : justBefore(to));
  const hours = (to.getTime() - from.getTime()) / HOUR;
  const every = hours > 18 ? 3 : 4;
  const is12 = hourFormat === '12';
  const ticks = Array.from({ length: Math.ceil(hours / every) }, (_, index) => {
    const at = new Date(from.getTime() + index * every * HOUR);
    const name = at.getHours() === 0 ? 'Midnight' : 'Noon';
    return { at, label: is12 && at.getHours() % 12 === 0 ? name : hour(at) };
  });
  if (!readings) return <Skeleton style={{ height: height + 38 }} />;
  return (
    <Roll
      label={`${room.name}, ${hour(from)} to ${hour(to)}`}
      readings={readings}
      from={from}
      to={to}
      height={height}
      ticks={ticks}
      marks={marks}
      ahead={
        isNow ? at => settingAt(house.controls, room, at).target : undefined
      }
      hasPens={isNow}
    />
  );
}
