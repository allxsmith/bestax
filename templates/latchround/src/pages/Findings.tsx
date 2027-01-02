import { Link } from 'react-router';
import { Paragraph, Title } from '@allxsmith/bestax-bulma';
import { low, SEVERITIES } from '../blocks/skelderby-world';
import { useTitle } from '../composites/hooks.ts';
import { standing, starting } from '../composites/words.ts';
import { useLatchround } from '../latchround.tsx';
import { lastLook } from '../reach.ts';

/** Everything the scans found, with when each was last looked at. */
export function Findings() {
  useTitle('Findings');
  const { rooms, findings, scans, lastNight } = useLatchround();
  const rows = findings
    .map(finding => ({ finding, look: lastLook(rooms, finding, scans) }))
    .toSorted(
      (one, two) =>
        SEVERITIES.indexOf(one.finding.severity) -
        SEVERITIES.indexOf(two.finding.severity)
    );
  const dark = rows.filter(({ look }) => look !== lastNight).length;
  return (
    <div className="wrap page">
      <Title as="h1" className="heading-1">
        {starting(rows.length, 'finding')}, {dark ? low(dark) : 'none'} in the
        dark
      </Title>
      <Paragraph className="lead is-quiet" mb="0">
        A finding can only be closed by a scan that went back to its page and
        didn’t see it.
      </Paragraph>
      <ul className="rows findings">
        {rows.map(({ finding, look }) => (
          <li key={finding.id}>
            <p className="finding-id">
              <strong>{finding.id}</strong>
              <span className="is-quiet">{finding.severity}</span>
            </p>
            <div>
              <Link to={`/findings/${finding.id}`} className="row-link">
                {finding.title}
              </Link>
              <p className="is-quiet">{finding.fix}</p>
            </div>
            <div>
              <strong>
                {rooms.find(({ id }) => id === finding.room)?.name ??
                  'Not on the plan'}
              </strong>
              <p className="is-quiet">{finding.page}</p>
            </div>
            <span
              className={look === lastNight ? 'sign is-lit' : 'sign hatched'}
            >
              <span className="on-hatch">{standing(finding, scans, look)}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
