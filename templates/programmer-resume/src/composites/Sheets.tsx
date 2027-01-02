import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { addressOf, isIn, type Pick } from '../data/pick';
import { RESUME, type Project } from '../data/resume';
import { slug, years } from '../data/words';
import { Hit } from './Hit';
import { LanguageBars } from './LanguageBars';

function Part({ name, children }: { name: string; children: ReactNode }) {
  return (
    <section className="part">
      <h2>
        <Hit>{name}</Hit>
      </h2>
      <div>{children}</div>
    </section>
  );
}

/** A project's name, which goes to its code, or else to its place in the log. */
export function ProjectLink({
  project,
  pick,
}: {
  project: Project;
  pick: Pick;
}) {
  const name = <Hit>{project.name}</Hit>;
  return project.url ? (
    <a href={project.url}>{name}</a>
  ) : (
    <Link
      to={{ ...addressOf({ ...pick, as: 'log' }), hash: slug(project.name) }}
    >
      {name}
    </Link>
  );
}

/** Who they are, in the words for this reader, and the work. */
export function FirstSheet({ pick }: { pick: Pick }) {
  const shown = isIn(pick);
  return (
    <>
      <header className="name">
        <h1>
          <Hit>{RESUME.name}</Hit>
        </h1>
        <p className="name-role">
          <Hit>{RESUME.role[pick.who]}</Hit>
        </p>
        <ul className="name-ways">
          <li>
            <a href={`mailto:${RESUME.email}`}>
              <Hit>{RESUME.email}</Hit>
            </a>
          </li>
          <li>
            <Link to="/">
              <Hit>{RESUME.site}</Hit>
            </Link>
          </li>
          <li>
            <Hit>{RESUME.place}</Hit>
          </li>
        </ul>
        <p className="name-about">
          <Hit>{RESUME.about[pick.who]}</Hit>
        </p>
      </header>
      <Part name="Work">
        {RESUME.work.map(job => (
          <article
            key={`${job.at} ${job.from}`}
            className="job"
            data-entry={job.at}
            tabIndex={-1}
          >
            <div className="job-head">
              <h3>
                <Hit>{job.at}</Hit>{' '}
                <span>
                  <Hit>{job.role}</Hit>
                </span>
              </h3>
              <p className="when">
                <Hit>{years(job)}</Hit>
              </p>
            </div>
            <ul className="dashes">
              {job.lines.filter(shown).map(({ say }) => (
                <li key={say}>
                  <Hit>{say}</Hit>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </Part>
    </>
  );
}

/** What they've made, what they write it in, and where they learned to. */
export function SecondSheet({ pick }: { pick: Pick }) {
  const shown = isIn(pick);
  const projects = RESUME.projects.filter(shown);
  const talks = RESUME.talks.filter(shown);
  return (
    <>
      {projects.length > 0 && (
        <Part name="Projects">
          <ul className="projects">
            {projects.map(project => (
              <li key={project.name}>
                <b>
                  <ProjectLink project={project} pick={pick} />
                </b>
                <span>
                  <Hit>{project.does}</Hit>
                </span>
                <span className="projects-in">
                  <Hit>{project.in}</Hit>
                </span>
              </li>
            ))}
          </ul>
        </Part>
      )}
      <Part name="Languages">
        <LanguageBars />
      </Part>
      <Part name="School">
        <ul>
          {RESUME.school.map(each => (
            <li key={`${each.at} ${each.from}`} className="row">
              <span>
                <b>
                  <Hit>{each.at}</Hit>
                </b>
                , <Hit>{each.what}</Hit>
              </span>
              <span className="when">
                <Hit>{years(each)}</Hit>
              </span>
            </li>
          ))}
        </ul>
      </Part>
      {talks.length > 0 && (
        <Part name="Talks">
          <ul>
            {talks.map(each => (
              <li key={`${each.title} ${each.year}`} className="row">
                <span>
                  <b>
                    <Hit>{each.title}</Hit>
                  </b>
                  , <Hit>{each.at}</Hit>
                </span>
                <span className="when">
                  <Hit>{String(each.year)}</Hit>
                </span>
              </li>
            ))}
          </ul>
        </Part>
      )}
    </>
  );
}
