import { Flex, Progress } from '@allxsmith/bestax-bulma';
import { inStage, NOW, type Day } from '../data/day.ts';
import { count } from '../data/format.ts';
import { MINUTES_FULL, ROOM_DAYS } from '../data/figures.ts';
import { Panel } from './Panel.tsx';

/** Waiting this many minutes is worth a color. */
const LONG_WAIT = 20;
/** Where a wait's bar is full, in minutes, unless someone has waited longer. */
const FULL_WAIT = 45;

/** Who sits in the waiting room, the longest there first. */
export function WaitingNow({ day }: { day: Day }) {
  const waiting = [...inStage(day, 'waiting')].sort(
    (one, two) => one.arrives - two.arrives
  );
  const full = Math.max(
    FULL_WAIT,
    ...waiting.map(({ arrives }) => NOW - arrives)
  );
  return (
    <Panel
      title={`${waiting.length} in the waiting room`}
      note="Minutes since each checked in."
    >
      <ul className="waiting">
        {waiting.map(({ no, clinician, arrives }) => {
          const minutes = NOW - arrives;
          return (
            <li key={no}>
              <Flex justifyContent="space-between" gap="1" mb="1">
                <span>
                  <strong>Visit {no}</strong>{' '}
                  <span className="is-quiet">for {clinician.short}</span>
                </span>
                <strong
                  className={minutes >= LONG_WAIT ? 'is-late' : undefined}
                >
                  {minutes} min
                </strong>
              </Flex>
              <Progress
                color="warning"
                size="small"
                value={minutes}
                max={full}
                aria-hidden="true"
              />
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

/** Each room, who has it and for how long. */
export function RoomsNow() {
  const free = ROOM_DAYS.filter(room => !room.now && !room.isCleaned).length;
  return (
    <Panel
      title="Rooms now"
      note={`${free} of ${ROOM_DAYS.length} are free. For ${count(MINUTES_FULL, 'minute')} today none was: all were in use or being cleaned.`}
    >
      <ul className="rooms">
        {ROOM_DAYS.map(({ room, now, isCleaned }) => (
          <li key={room} className={now ? 'room is-taken' : 'room'}>
            <Flex justifyContent="space-between">
              <strong>
                <span className="is-sr-only">Room </span>
                {room}
              </strong>
              {now && <span className="is-quiet">{NOW - now.since} min</span>}
            </Flex>
            <span className={now ? undefined : 'is-quiet'}>
              {now ? now.clinician.short : isCleaned ? 'Being cleaned' : 'Free'}
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
