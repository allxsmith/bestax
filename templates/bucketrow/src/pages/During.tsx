import { DescriptionList, Paragraph, Title } from '@allxsmith/bestax-bulma';
import { team } from '../blocks/skelderby-world';
import { useLatest } from '../bucketrow.ts';
import { useTitle } from '../composites/hooks.ts';
import { Row } from '../composites/Row.tsx';
import { Top } from '../composites/Top.tsx';
import { clock, clockOf, long, spanOf, toldTo } from '../telling.ts';
import { NotFound } from './NotFound.tsx';

const Lines = ({ title, lines }: { title: string; lines: string[] }) => (
  <section>
    <Title as="h2" className="heading-2">
      {title}
    </Title>
    <ul className="lines">
      {lines.map(line => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  </section>
);

/** How it stood at one time, with what nobody knew yet. */
export function During() {
  const incident = useLatest();
  useTitle(incident ? 'During' : 'Page not found');
  if (!incident) return <NotFound />;
  const {
    minutes: now,
    headline,
    known,
    unknown,
    crew,
    next,
  } = incident.standing;
  const notice = toldTo(incident, 'customers')
    .filter(moment => moment.minutes <= now)
    .at(-1);
  return (
    <>
      <Top
        line={`As it stood at ${clock(now)}, ${long(now - spanOf(incident).start)} in`}
        title={headline}
      >
        <Row incident={incident} reader="responders" until={now} />
      </Top>
      <div className="wrap page during">
        <Lines title="What we know" lines={known} />
        <Lines title="What we don’t" lines={unknown} />
        <section>
          <Title as="h2" className="heading-2">
            Who’s on it
          </Title>
          <DescriptionList hasDividers className="facts is-crew">
            {crew.map(({ role, name, team: id, does }) => (
              <DescriptionList.Item
                key={role}
                label={role}
                value={
                  <>
                    {name}, {team(id).name}
                    <span className="crew-does is-quiet">{does}</span>
                  </>
                }
              />
            ))}
          </DescriptionList>
        </section>
        <section>
          <Title as="h2" className="heading-2">
            What’s next
          </Title>
          <DescriptionList hasDividers className="facts is-next">
            {next.map(({ team: id, does }) => (
              <DescriptionList.Item
                key={does}
                label={team(id).name}
                value={does}
              />
            ))}
          </DescriptionList>
          <div className="notice">
            <Paragraph className="is-quiet">
              {notice
                ? `What customers see right now, since ${clockOf(notice)}`
                : 'What customers see right now'}
            </Paragraph>
            <Paragraph className="notice-words">
              {notice?.customers ?? 'Nothing. Nobody has told them yet.'}
            </Paragraph>
          </div>
        </section>
      </div>
    </>
  );
}
