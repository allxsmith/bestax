import type { ReactNode } from 'react';
import { Hit } from '../composites/Hit';
import { ProjectLink } from '../composites/Sheets';
import { useDesk, useTitle } from '../composites/hooks';
import { isIn } from '../data/pick';
import { RESUME } from '../data/resume';
import { slug, years } from '../data/words';

/** The command's name is the last name. */
const NAME = slug(RESUME.name.split(' ').at(-1)!);
const SIGN = `${NAME.toUpperCase()}(1)`;

function Part({ name, children }: { name: string; children: ReactNode }) {
  return (
    <section data-entry={name} tabIndex={-1}>
      <h2>
        <Hit>{name}</Hit>
      </h2>
      <div className="man-in">{children}</div>
    </section>
  );
}

/** The same resume as a manual page: `man castellow`. */
export function ManView() {
  const { pick } = useDesk();
  useTitle('the manual page');
  const shown = isIn(pick);
  const options = RESUME.work
    .flatMap(({ lines }) => lines)
    .filter(line => line.flag && shown(line));
  const history = [
    ...RESUME.work.map(job => ({ ...job, what: job.role })),
    ...RESUME.school,
  ];
  return (
    <div className="man">
      <h1 className="man-head">
        <span>{SIGN}</span>
        <span className="is-wide-only" aria-hidden="true">
          People who fix things
        </span>
        <span aria-hidden="true">{SIGN}</span>
      </h1>
      <Part name="NAME">
        <Hit>{NAME}</Hit> - <Hit>{RESUME.tagline}</Hit>
      </Part>
      <Part name="SYNOPSIS">
        <b>
          <Hit>{NAME}</Hit>
        </b>{' '}
        {options.map(({ flag }) => (
          <span key={flag}>
            [
            <b>
              <Hit>{`--${flag}`}</Hit>
            </b>
            ]{' '}
          </span>
        ))}
        <u>team</u>
      </Part>
      <Part name="DESCRIPTION">
        <Hit>{RESUME.about[pick.who]}</Hit>
      </Part>
      {options.length > 0 && (
        <Part name="OPTIONS">
          <dl>
            {options.map(({ flag, say }) => (
              <div key={flag}>
                <dt>
                  <Hit>{`--${flag}`}</Hit>
                </dt>
                <dd className="man-in">
                  <Hit>{say}</Hit>
                </dd>
              </div>
            ))}
          </dl>
        </Part>
      )}
      <Part name="HISTORY">
        <ul>
          {history.map(each => (
            <li key={`${each.at} ${each.from}`}>
              <span className="man-when">
                <Hit>{years(each)}</Hit>{' '}
              </span>
              <span>
                <b>
                  <Hit>{each.at}</Hit>
                </b>
                , <Hit>{each.what}</Hit>
              </span>
            </li>
          ))}
        </ul>
      </Part>
      <Part name="BUGS">
        <Hit>{RESUME.bugs}</Hit>
      </Part>
      <Part name="SEE ALSO">
        {RESUME.projects.filter(shown).map(project => (
          <span key={project.name}>
            <ProjectLink project={project} pick={pick} />
            (1),{' '}
          </span>
        ))}
        <a href={`mailto:${RESUME.email}`}>
          <Hit>{RESUME.email}</Hit>
        </a>
      </Part>
    </div>
  );
}
