import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '@allxsmith/bestax-bulma';
import {
  awayOn,
  awayText,
  dueToday,
  hasStarted,
  isLate,
  jobOf,
  soFar,
  tableText,
  TODAY,
  useOffice,
  waiting,
  waitOf,
  waitText,
  weekday,
} from '../bakehouse';
import { ChairIcon } from '../composites/Chair';
import { Face } from '../composites/Face';
import { LongTable } from '../composites/LongTable';
import { PageHead } from '../composites/PageHead';
import { Paths, SmallTable, TableInWords } from '../composites/Paths';
import { Sheet } from '../composites/Sheet';
import { useWide } from '../composites/useWide';

/** How many of who's waiting are shown before the rest are asked for. */
const FIRST_FEW = 6;
/** And beside the two lists on a wide screen, which are about as tall as this. */
const FIRST_FEW_WIDE = 8;

function WaitedLongest() {
  const office = useOffice();
  const [isAll, setIsAll] = useState(false);
  const all = waiting(office);
  const few = useWide(1024) ? FIRST_FEW_WIDE : FIRST_FEW;
  return (
    <Sheet
      title="Waited longest"
      className="waited"
      aside={
        all.length > few && (
          <Button
            color="text"
            size="small"
            aria-expanded={isAll}
            onClick={() => setIsAll(!isAll)}
          >
            {isAll ? 'Fewer' : `All ${all.length}`}
          </Button>
        )
      }
    >
      {all.length ? (
        <ul>
          {all.slice(0, isAll ? undefined : few).map(one => {
            const to = `/hiring/${one.job}/${one.id}`;
            const does = one.stage === 'New' ? 'Read it' : 'Answer';
            return (
              <li key={one.id}>
                <Face name={one.name} look={isLate(one) ? 'late' : 'waiting'} />
                <span className="who">
                  <Link to={to}>{one.name}</Link>
                  <span className="is-quiet">
                    {jobOf(office, one.job)?.title}, {soFar(one)}
                  </span>
                </span>
                <strong className={isLate(one) ? 'is-late' : ''}>
                  {waitText(waitOf(one)!)}
                </strong>
                <Button
                  as={Link}
                  to={to}
                  size="small"
                  aria-label={`${does}: ${one.name}`}
                  className="does"
                >
                  {does}
                </Button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="is-quiet nothing">
          Nobody is waiting for you. Everyone has heard, or it’s their turn.
        </p>
      )}
    </Sheet>
  );
}

export function TablePage() {
  const office = useOffice();
  const isWide = useWide(1280);
  const { title, text } = tableText(office);
  const due = dueToday(office);
  const away = office.people.filter(each => hasStarted(each) && awayOn(each));
  return (
    <>
      <div className="table-top">
        <PageHead title={title} text={text} />
        <div className="site-row">
          {isWide ? (
            <>
              <LongTable />
              <TableInWords />
            </>
          ) : (
            <>
              <Paths />
              <SmallTable />
            </>
          )}
          <ul className="table-key" aria-label="What the marks mean">
            <li>
              <span className="key-dot is-waiting" />
              Waiting for us
            </li>
            <li>
              <span className="key-dot" />A date is set, or it’s their turn
            </li>
            <li>
              <ChairIcon />
              Empty chair
            </li>
            <li>
              <span className="key-away" />
              Away, or starting soon
            </li>
          </ul>
        </div>
      </div>
      <div className="site-row page is-morning">
        <WaitedLongest />
        <div className="page-side">
          <Sheet title={`Today, ${weekday(TODAY)}`}>
            {due.length ? (
              <ul className="due">
                {due.map(each => (
                  <li key={each.id}>
                    <span className="is-quiet">{each.when}</span>
                    <span>
                      <Link to={each.to}>{each.title}</Link>
                      <span className="is-quiet">{each.text}</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="is-quiet nothing">Nothing else for today.</p>
            )}
          </Sheet>
          <Sheet title="Away today">
            {away.length ? (
              <ul className="away">
                {away.map(each => (
                  <li key={each.id}>
                    <Face name={each.name} look="soft" size="small" />
                    <Link to={`/people/${each.id}`}>{each.name}</Link>
                    <span className="is-quiet">{awayText(each)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="is-quiet nothing">Everybody is in.</p>
            )}
          </Sheet>
        </div>
      </div>
    </>
  );
}
