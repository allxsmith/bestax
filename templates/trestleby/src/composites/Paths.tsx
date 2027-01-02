// The same picture for a phone, where each empty chair has its own short path
// and the table sits below them.
import { Link } from 'react-router';
import { Title } from '@allxsmith/bestax-bulma';
import {
  askingFor,
  awayText,
  daysFrom,
  FROM_CHAIR,
  initials,
  isLate,
  nextText,
  openJobs,
  several,
  TEAM_IDS,
  TEAMS,
  useOffice,
  waitOf,
  type Applicant,
  type Job,
} from '../bakehouse';
import { ChairIcon } from './Chair';
import { Face } from './Face';

const faceOf = (one: Applicant) =>
  isLate(one) ? 'late' : waitOf(one) === undefined ? 'soft' : 'waiting';

function PathCard({ job }: { job: Job }) {
  const asking = askingFor(useOffice(), job.id);
  return (
    <section className="path-card">
      <div className="path-card-head">
        <ChairIcon />
        <div>
          <Title as="h2">
            <Link to={`/hiring/${job.id}`}>{job.title}</Link>
          </Title>
          <p className="is-quiet">
            Empty {several(daysFrom(job.emptySince), 'day')}
          </p>
        </div>
      </div>
      <dl>
        {FROM_CHAIR.map(stage => {
          const here = asking.filter(one => one.stage === stage);
          return (
            <div key={stage}>
              <dt>{stage}</dt>
              {here.length ? (
                <dd>
                  <ul>
                    {here.map(one => {
                      const days = waitOf(one);
                      return (
                        <li key={one.id}>
                          <Link
                            to={`/hiring/${one.job}/${one.id}`}
                            aria-label={`${one.name}. ${nextText(one)}.`}
                          >
                            <Face
                              name={one.name}
                              look={faceOf(one)}
                              size="small"
                            />
                            {days ? (
                              <small className={isLate(one) ? 'is-late' : ''}>
                                {days}d
                              </small>
                            ) : null}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </dd>
              ) : (
                <dd className="is-quiet">Nobody yet</dd>
              )}
            </div>
          );
        })}
      </dl>
    </section>
  );
}

export function Paths() {
  const office = useOffice();
  return (
    <div className="paths">
      {openJobs(office).map(job => (
        <PathCard key={job.id} job={job} />
      ))}
    </div>
  );
}

export function SmallTable() {
  const office = useOffice();
  return (
    <div className="small-table">
      {TEAM_IDS.map(team => (
        <section key={team}>
          <Title as="h2">{TEAMS[team].name}</Title>
          <ul>
            {office.people
              .filter(each => each.team === team)
              .map(each => {
                const away = awayText(each);
                return (
                  <li key={each.id}>
                    <Link
                      to={`/people/${each.id}`}
                      aria-label={`${each.name}${away ? `. ${away}` : ''}`}
                      className={`small-plate ${away ? (away.startsWith('Starts') ? 'is-new' : 'is-away') : ''}`}
                    >
                      {initials(each.name)}
                    </Link>
                  </li>
                );
              })}
            {openJobs(office)
              .filter(job => job.team === team)
              .map(job => (
                <li key={job.id}>
                  <Link
                    to={`/hiring/${job.id}`}
                    aria-label={`Empty chair: ${job.title}`}
                    className="small-plate is-empty"
                  />
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** The long table in words, for who can't see it. */
export function TableInWords() {
  const office = useOffice();
  return (
    <div className="is-sr-only">
      {openJobs(office).map(job => (
        <section key={job.id}>
          <h2>{`${job.title}, empty ${several(daysFrom(job.emptySince), 'day')}`}</h2>
          <ul>
            {FROM_CHAIR.flatMap(stage =>
              askingFor(office, job.id)
                .filter(one => one.stage === stage)
                .map(one => (
                  <li
                    key={one.id}
                  >{`${stage}: ${one.name}. ${nextText(one)}.`}</li>
                ))
            )}
          </ul>
        </section>
      ))}
      <h2>At the table</h2>
      <ul>
        {TEAM_IDS.map(team => (
          <li key={team}>
            {`${TEAMS[team].name}: ${office.people
              .filter(each => each.team === team)
              .map(each => {
                const away = awayText(each);
                return `${each.name}${away ? ` (${away.toLowerCase()})` : ''}`;
              })
              .join(', ')}.`}
          </li>
        ))}
      </ul>
    </div>
  );
}
