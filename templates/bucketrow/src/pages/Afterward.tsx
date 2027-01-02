import type { CSSProperties } from 'react';
import { DescriptionList, Paragraph, Title } from '@allxsmith/bestax-bulma';
import { date, due, finding, md, s, team } from '../blocks/skelderby-world';
import { useLatest } from '../bucketrow.ts';
import { useTitle } from '../composites/hooks.ts';
import { Top } from '../composites/Top.tsx';
import type { Change } from '../incidents.ts';
import {
  between,
  dayOf,
  long,
  longestOf,
  partsOf,
  short,
  whereTimeWent,
  type HungIncident,
} from '../telling.ts';
import { NotFound } from './NotFound.tsx';

/** When a change will be made, or that it has been. */
function whenOf({ finding: id, due: day, isDone }: Change) {
  if (isDone) return 'Done';
  if (id) return `Due ${md(due(finding(id)))}`;
  return day ? `Due ${md(date(day))}` : 'No day yet';
}

/** What it came to, in people and boats. */
function costsOf({ late, checkedByHand, missedBoat }: HungIncident) {
  const minutes = late.map(boat => String(between(boat.due, boat.left)));
  const by = new Intl.ListFormat('en-US').format(minutes);
  return [
    {
      count: checkedByHand,
      what: `${s(checkedByHand, 'person', 'people')} checked by hand`,
    },
    {
      count: late.length,
      what: `${s(late.length, 'sailing')} left late${by && `, by ${by} minutes`}`,
    },
    {
      count: missedBoat,
      what: `${s(missedBoat, 'person', 'people')} missed a boat`,
    },
  ];
}

/** How long each part took, what will change, and what it cost. */
export function Afterward() {
  const incident = useLatest();
  useTitle(incident ? 'Afterward' : 'Page not found');
  if (!incident) return <NotFound />;
  const parts = partsOf(incident);
  const longest = longestOf(parts);
  return (
    <>
      <Top
        line={`${incident.title}, ${dayOf(incident)}`}
        title={whereTimeWent(incident)}
      >
        {/* The list under it has the same minutes, with what each part is. */}
        {parts.length > 0 && (
          <div className="parts-bar" aria-hidden="true">
            {parts.map(part => (
              <div
                key={part.id}
                className={part === longest ? 'is-longest' : undefined}
                style={{ flexGrow: part.minutes }}
              >
                {short(part.minutes)}
              </div>
            ))}
          </div>
        )}
      </Top>
      <div className="wrap">
        {parts.length > 0 && (
          <ul className="parts">
            {parts.map(part => (
              <li
                key={part.id}
                style={
                  {
                    '--share': part.minutes / (longest?.minutes || 1),
                  } as CSSProperties
                }
              >
                <Title as="h2" className="heading-3">
                  {part.name}
                </Title>
                <Paragraph className="part-minutes">
                  <span className="is-hidden-tablet">
                    {short(part.minutes)}
                  </span>
                  <span className="is-hidden-mobile">{long(part.minutes)}</span>
                </Paragraph>
                <Paragraph className="part-note is-quiet">
                  {part.note}
                </Paragraph>
              </li>
            ))}
          </ul>
        )}
        <div className="after">
          <section>
            <Title as="h2" className="heading-2">
              What will change
            </Title>
            <ul className="lines changes">
              {incident.changes.map(change => (
                <li key={change.what}>
                  <div>
                    <Title as="h3" className="heading-3">
                      {change.what}
                    </Title>
                    <Paragraph className="is-quiet">
                      {team(change.team).name}
                      {change.finding && `, as ${change.finding}`}
                    </Paragraph>
                  </div>
                  <span>{whenOf(change)}</span>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <Title as="h2" className="heading-2">
              What it cost
            </Title>
            <DescriptionList
              orientation="horizontal"
              hasDividers
              className="facts is-cost"
            >
              {costsOf(incident).map(({ count, what }) => (
                <DescriptionList.Item key={what} label={count} value={what} />
              ))}
            </DescriptionList>
            <Paragraph className="side-end is-quiet">
              {incident.uncounted}
            </Paragraph>
          </section>
        </div>
      </div>
    </>
  );
}
