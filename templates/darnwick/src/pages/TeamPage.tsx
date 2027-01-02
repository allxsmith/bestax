import { Link, useParams } from 'react-router';
import { Container, Paragraph, Title } from '@allxsmith/bestax-bulma';
import {
  SERVICES,
  TEAMS,
  md,
  s,
  team,
  type TeamId,
} from '../blocks/skelderby-world';
import { HoursNeeded } from '../composites/HoursNeeded';
import { HoursStepper } from '../composites/HoursStepper';
import { Panel } from '../composites/Panel';
import { Spool } from '../composites/Spool';
import { useDesk } from '../composites/desk';
import { useInView, useTitle } from '../composites/hooks';
import { dayOf, lateOf, shortest } from '../data/plan';
import { NotFound } from './NotFound';

export function TeamPage() {
  const { id } = useParams();
  const known = TEAMS.find(one => one.id === id);
  return known ? <TeamPlan id={known.id} /> : <NotFound />;
}

function TeamPlan({ id }: { id: TeamId }) {
  const { jobs: all, hours } = useDesk();
  const { name, about } = team(id);
  useTitle(name);
  const navRef = useInView(id);
  const jobs = all.filter(job => job.team === id);
  const gap = shortest(jobs, hours[id]);
  const short = gap ? Math.ceil(gap.short - 0.001) : 0;

  return (
    <Container className="page-width page-top">
      <nav className="picks-row" aria-label="Teams" ref={navRef}>
        {TEAMS.map(one => (
          <Link
            key={one.id}
            to={`/teams/${one.id}`}
            className="pick"
            aria-current={one.id === id ? 'page' : undefined}
          >
            {one.name}
          </Link>
        ))}
      </nav>
      <div className="team-head">
        <Title as="h1" mb="0">
          {gap && lateOf(jobs).length > 0
            ? `${name} is ${short} ${s(short, 'hour')} short by ${md(gap.job.dueOn)}`
            : `${name} has the hours it needs`}
        </Title>
        <div className="team-hours">
          <Spool hours={hours[id]} />
          <HoursStepper id={id} />
          <span className="is-quiet">a week</span>
        </div>
      </div>
      {jobs.length > 0 && (
        <Panel
          title="Hours due against hours there"
          lead="Where the steps climb above the line, something runs late."
        >
          <HoursNeeded jobs={jobs} hours={hours[id]} />
          <div className="keys is-quiet">
            <span className="with-mark">
              <span className="key-line" />
              Hours of fixes due by then
            </span>
            <span className="with-mark">
              <span className="key-line is-dashed" />
              Hours the team has by then
            </span>
            {gap && (
              <span className="with-mark">
                <span className="key-short" />
                Short
              </span>
            )}
          </div>
        </Panel>
      )}
      <div className="pair is-wide-first">
        <Panel title="In this order">
          {jobs.length === 0 && <Paragraph>Nothing left to fix.</Paragraph>}
          <ol className="lines">
            {jobs.map((job, place) => (
              <li key={job.fix.id} className="order-line">
                <strong className="is-quiet" aria-hidden="true">
                  {place + 1}
                </strong>
                <div>
                  <Link to={`/findings/${job.fix.id}`}>{job.fix.title}</Link>
                  <span className="is-quiet">
                    {job.fix.hours} {s(job.fix.hours, 'hour')},{' '}
                    <span className="is-whole">
                      {md(dayOf(Math.floor(job.start)))} to {md(job.doneOn)}
                    </span>
                  </span>
                </div>
                <span className={job.late ? 'is-late' : 'is-quiet'}>
                  {job.late
                    ? `${job.late} ${s(job.late, 'day')} late`
                    : `due ${md(job.dueOn)}`}
                </span>
              </li>
            ))}
          </ol>
        </Panel>
        <Panel title={`About ${name}`} lead={`${about}.`}>
          <ul className="lines">
            {SERVICES.filter(one => one.team === id).map(one => (
              <li key={one.id}>
                <strong>{one.name}</strong>
                <span className="is-quiet">{one.holds}</span>
              </li>
            ))}
          </ul>
          <Paragraph className="is-quiet sheet-note">
            Hours belong to the team. Darnwick never shows one person’s.
          </Paragraph>
        </Panel>
      </div>
    </Container>
  );
}
