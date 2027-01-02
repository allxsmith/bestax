import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { Span, Tooltip } from '@allxsmith/bestax-bulma';
import { SHORT, md, s } from '../blocks/skelderby-world';
import { dayOf, type Job } from '../data/plan';
import { HoursStepper } from './HoursStepper';
import { Spool } from './Spool';
import { DAYS, Strip, clothSize } from './Strip';
import { useDesk } from './desk';
import { useIsPhone, useWidth } from './hooks';

/** Half a tooltip's width, in pixels (`.patch-place` in index.css). */
const HALF_TIP = 120;

const WEEKS = Array.from({ length: DAYS / 5 }, (_, week) => week);

/** A patch in words: what it is, when it's done, and when it's due. */
const inWords = ({ fix, doneOn, dueOn, late }: Job) =>
  `${fix.id}, ${SHORT[fix.id] ?? fix.title}. Done ${md(doneOn)}, due ${md(dueOn)}${late ? `, ${late} working ${s(late, 'day')} late` : ''}`;

/**
 * Every team's hours, and the fixes they pay for, darned one after another.
 * Each patch is a link to its finding, so the links read as the list the
 * drawing shows, and one too narrow to hold its name gives it on hover and
 * with the keyboard's focus.
 */
export function Cloth() {
  const { desk, jobs, before, isMoved, hours } = useDesk();
  const isSmall = useIsPhone();
  const [widthRef, width] = useWidth<HTMLDivElement>();
  const { height, top, patch } = clothSize(isSmall);
  const x = (day: number) => (day / DAYS) * width;

  return (
    <div className="cloth">
      <div className="cloth-row is-ruler">
        <Span className="is-quiet cloth-heading">Hours a week for fixes</Span>
        <div className="cloth-weeks" ref={widthRef} aria-hidden="true">
          {WEEKS.map(week => (
            <span key={week} className="is-quiet">
              {md(dayOf(week * 5))}
            </span>
          ))}
        </div>
      </div>
      {desk.teams.map(({ id, name, usual }) => {
        const mine = jobs.filter(job => job.team === id);
        // A fix with no room left on the cloth has no patch for a link.
        const shown = mine.filter(
          job => job.start < DAYS && (!width || x(job.start) <= width - 12)
        );
        const further = mine.length - shown.length;
        const moved = hours[id] - usual;
        return (
          <div key={id} className="cloth-row">
            <div className="cloth-team">
              <Spool hours={hours[id]} size={isSmall ? 34 : 46} />
              <div className="cloth-hours">
                <strong>
                  {name}
                  {moved !== 0 && (
                    <Span className="is-quiet" textSize="7" ml="2">
                      {moved > 0 ? '+' : '−'}
                      {Math.abs(moved)}
                    </Span>
                  )}
                </strong>
                <HoursStepper id={id} />
              </div>
            </div>
            {/* As tall before its width is known, so going back to this page
                lands where it was left. */}
            <div className="cloth-strip" style={{ minHeight: height }}>
              {width > 0 && (
                <Strip
                  jobs={mine}
                  before={
                    isMoved ? before.filter(job => job.team === id) : undefined
                  }
                  width={width}
                  isSmall={isSmall}
                />
              )}
              {mine.length === 0 ? (
                <Span className="is-quiet cloth-none">Nothing left to fix</Span>
              ) : (
                <ol aria-label={`${name}’s fixes, in order`}>
                  {shown.map(job => {
                    const from = x(job.start);
                    const across = Math.max(
                      12,
                      Math.min(x(job.end), width) - from
                    );
                    // A tooltip at either end moves in, to stay on the cloth.
                    const middle = from + across / 2;
                    const shift =
                      Math.max(0, HALF_TIP - middle) -
                      Math.max(0, middle + HALF_TIP - width);
                    return (
                      <li
                        key={job.fix.id}
                        style={
                          {
                            top,
                            height: patch,
                            insetInlineStart: from,
                            width: across,
                            '--patch-tip-shift': `${shift}px`,
                          } as CSSProperties
                        }
                      >
                        <Tooltip
                          content={inWords(job)}
                          describesTrigger={false}
                          multiline
                          className="patch-place"
                        >
                          <Link
                            to={`/findings/${job.fix.id}`}
                            className="patch"
                            aria-label={inWords(job)}
                          />
                        </Tooltip>
                      </li>
                    );
                  })}
                  {further > 0 && (
                    <li>
                      <Span visibility="sr-only">
                        {further} more {s(further, 'goes', 'go')} on past the
                        cloth
                      </Span>
                    </li>
                  )}
                </ol>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
