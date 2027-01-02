import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { Icon, Paragraph, Title } from '@allxsmith/bestax-bulma';
import { date, md, s, words } from '../blocks/skelderby-world';
import { useIncidents } from '../bucketrow.ts';
import { useTitle } from '../composites/hooks.ts';
import { Top } from '../composites/Top.tsx';
import { minutesLong, pageOf, short, type ToldIncident } from '../telling.ts';

/** `Four incidents since February` */
function headline(incidents: ToldIncident[]) {
  const first = incidents.at(-1);
  if (!first) return 'No incidents yet';
  const month = date(first.day).toLocaleDateString('en-US', {
    month: 'long',
    timeZone: 'UTC',
  });
  return `${words(incidents.length)} ${s(incidents.length, 'incident')} since ${month}`;
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Every incident and how long it lasted. */
export function AllIncidents() {
  const incidents = useIncidents();
  useTitle('All incidents');
  const [longest] = [...incidents].sort(
    (a, b) => minutesLong(b) - minutesLong(a)
  );
  return (
    <>
      <Top
        title={headline(incidents)}
        text="How long each one lasted, from the first sign to the last check."
      />
      {longest && (
        <div className="wrap">
          <ul className="incidents">
            {incidents.map(incident => (
              <li
                key={incident.id}
                style={
                  {
                    '--share': minutesLong(incident) / minutesLong(longest),
                  } as CSSProperties
                }
              >
                <span className="is-quiet">{md(date(incident.day))}</span>
                <Title as="h2" className="heading-3">
                  <Link to={pageOf(incident, incidents)}>{incident.title}</Link>
                </Title>
                <Icon name="arrow-right" />
                <span className="incident-bar" />
                <span className="incident-long">
                  {short(minutesLong(incident))}
                </span>
              </li>
            ))}
          </ul>
          <Paragraph className="incidents-note is-quiet">
            A long one isn’t a bad team. {capital(longest.called)} took longest
            because {longest.lastedBecause}.
          </Paragraph>
        </div>
      )}
    </>
  );
}
