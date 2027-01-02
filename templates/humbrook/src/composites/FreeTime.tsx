// The strip of a day: who is busy when, on both clocks, with the time picked
// across all of them.
import type { CSSProperties } from 'react';
import { Box, Span } from '@allxsmith/bestax-bulma';
import { useTeam } from '../blocks/scripted-team';
import { BOTH_IN, type Busy } from '../data/busy';
import { momentOf } from '../data/zones';
import { Face } from './Face';
import { useHumbrook } from './humbrook';
import { inCorrow, inSaltern } from './times';
import { listed } from './words';

const LENGTH = BOTH_IN.to - BOTH_IN.from;
const HOURS = Array.from(
  { length: LENGTH / 60 },
  (_, k) => BOTH_IN.from + k * 60
);

const at = (from: number, to: number) => {
  const start = Math.max(0, from - BOTH_IN.from);
  const end = Math.min(LENGTH, to - BOTH_IN.from);
  return {
    insetInlineStart: `${(start / LENGTH) * 100}%`,
    width: `${(Math.max(0, end - start) / LENGTH) * 100}%`,
  } satisfies CSSProperties;
};
/** "12 PM", from "12:00 PM", and "12" on the narrowest phones. */
function Hour({ time }: { time: string }) {
  const [hour, half] = time.replace(':00', '').split(' ');
  return (
    <>
      {hour}
      <span className="free-time-half"> {half}</span>
    </>
  );
}

export function FreeTime({
  day,
  who,
  hours,
  from,
  minutes,
}: {
  day: string;
  who: string[];
  /** What fills each of their days, in the same order. */
  hours: Busy[][];
  from?: number;
  minutes: number;
}) {
  const { me } = useTeam();
  const { person } = useHumbrook();
  const moment = (time: number) => momentOf(day, time);
  const shown = (busy: Busy[]) =>
    busy.filter(one => one.to > BOTH_IN.from && one.from < BOTH_IN.to);
  const isPicked =
    from !== undefined && from < BOTH_IN.to && from + minutes > BOTH_IN.from;
  return (
    <Box className="free-time" mb="0">
      <div className="free-time-row free-time-hours" aria-hidden="true">
        <span>
          Corrow
          <br />
          Saltern Bay
        </span>
        <div>
          {HOURS.map(time => (
            <span key={time} style={at(time, time + 60)}>
              <Hour time={inCorrow(moment(time))} />
              <br />
              <Hour time={inSaltern(moment(time))} />
            </span>
          ))}
        </div>
      </div>
      <div className="free-time-people">
        <ul>
          {who.map((id, k) => {
            const name = id === me ? 'You' : (person(id)?.first ?? id);
            const busy = shown(hours[k]);
            return (
              <li key={id} className="free-time-row">
                <span aria-hidden="true">
                  <Face id={id} size={26} />
                  <span className="free-time-name">{name}</span>
                </span>
                <div aria-hidden="true">
                  {HOURS.slice(1).map(time => (
                    <hr key={time} style={at(time, time)} />
                  ))}
                  {busy.map(one => (
                    <span
                      key={`${one.from}-${one.to}`}
                      className={one.isSoft ? 'is-soft' : undefined}
                      style={at(one.from, one.to)}
                    >
                      {/* A short one has no room for a word. */}
                      {one.to - one.from >= 30 && (one.what ?? 'Busy')}
                    </span>
                  ))}
                </div>
                <Span visibility="sr-only">
                  {name}:{' '}
                  {busy.length
                    ? `${listed(
                        busy.map(
                          one =>
                            `${one.what ?? 'busy'} from ${inCorrow(moment(one.from))} to ${inCorrow(moment(one.to))}`
                        )
                      )}, Corrow time`
                    : 'free all afternoon'}
                </Span>
              </li>
            );
          })}
        </ul>
        {isPicked && (
          <div className="free-time-picked" aria-hidden="true">
            <span style={at(from, from + minutes)} />
          </div>
        )}
      </div>
    </Box>
  );
}
