// Which day suits whom, as a table of who said what.
import { Icon, Span, Strong, Table } from '@allxsmith/bestax-bulma';
import { useTeam } from '../blocks/scripted-team';
import { bestOf, type Says } from '../data/polls';
import { CORROW } from '../data/zones';
import { Face } from './Face';
import { dayOf, longDay } from './days';
import { useHumbrook } from './humbrook';
import { shortDay } from './times';

const MARKS: Record<Says, { icon: string; word: string }> = {
  yes: { icon: 'check', word: 'Can come' },
  no: { icon: 'xmark', word: 'Can’t' },
  maybe: { icon: 'question', word: 'Maybe' },
};

export interface PollRow {
  who: string;
  /** What they said of each day, or nothing before they have. */
  says?: Says[];
}

export const countsOf = (days: readonly number[], rows: PollRow[]) =>
  days.map((_, k) => rows.filter(({ says }) => says?.[k] === 'yes').length);

export function PollTable({
  title,
  days,
  rows,
}: {
  title: string;
  /** When it would start on each day. */
  days: number[];
  rows: PollRow[];
}) {
  const { me } = useTeam();
  const { person } = useHumbrook();
  const counts = countsOf(days, rows);
  const best = bestOf(counts);
  const column = (k: number) => (k === best ? 'is-best' : undefined);
  return (
    <div className="poll-table">
      <Table isFullwidth aria-label={`Which day suits for ${title}`}>
        <thead>
          <tr>
            <td />
            {days.map((at, k) => {
              const day = dayOf(at, CORROW);
              return (
                <th key={at} scope="col" className={column(k)}>
                  <span aria-hidden="true">{shortDay(day)}</span>
                  <Span visibility="sr-only">
                    {longDay(day)}
                    {k === best && ', suits most'}
                  </Span>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ who, says }) => (
            <tr key={who}>
              <th scope="row">
                <span className="poll-who">
                  <Face id={who} size={26} />
                  {who === me ? 'You' : person(who)?.first}
                </span>
              </th>
              {days.map((at, k) => {
                const mark = says && MARKS[says[k]];
                return (
                  <td key={at} className={column(k)}>
                    {mark ? (
                      <>
                        <span
                          className={`poll-mark is-${says[k]}`}
                          aria-hidden="true"
                        >
                          <Icon name={mark.icon} size="small" />
                        </span>
                        <Span visibility="sr-only">{mark.word}</Span>
                      </>
                    ) : (
                      <Span className="is-quiet" textSize="7">
                        Not yet
                      </Span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Can come</th>
            {counts.map((count, k) => (
              <td key={days[k]} className={column(k)}>
                <Strong>{count}</Strong>
              </td>
            ))}
          </tr>
        </tfoot>
      </Table>
    </div>
  );
}
