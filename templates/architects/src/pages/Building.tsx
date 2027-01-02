import { Link as RouterLink, useParams } from 'react-router';
import {
  Container,
  Icon,
  Link,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { Cut } from '../composites/Cut.tsx';
import { Front } from '../composites/Front.tsx';
import { Lines } from '../composites/Lines.tsx';
import { PageHead } from '../composites/PageHead.tsx';
import { PlanDrawing } from '../composites/PlanDrawing.tsx';
import { PHONE, useIsUnder } from '../composites/useIsUnder.ts';
import { count, figure, roughly } from '../format.ts';
import { projectOf, PROJECTS, type Project } from '../projects.ts';
import { NotFound } from './NotFound.tsx';

function rowsOf(project: Project) {
  const { client, wide, deep, area, cost, said, months, opened } = project;
  const isDone = !project.isBeingBuilt;
  return [
    { id: 'client', label: 'For', value: client },
    { id: 'size', label: 'Size', value: `${wide} by ${deep} feet` },
    ...(area
      ? [{ id: 'area', label: 'Inside', value: `${figure(area)} square feet` }]
      : []),
    { id: 'cost', label: isDone ? 'Cost' : 'Will cost', value: roughly(cost) },
    { id: 'said', label: 'We’d said', value: roughly(said) },
    {
      id: 'months',
      label: isDone ? 'Took' : 'Will take',
      value: count(months, 'month'),
    },
    { id: 'opened', label: isDone ? 'Opened' : 'Opens', value: opened },
  ];
}

/** One building: drawn large, then its story, its rooms and what went wrong. */
export function Building() {
  const { id } = useParams();
  const project = projectOf(id);
  const isPhone = useIsUnder(PHONE);
  if (!project) return <NotFound />;

  const { name, wide, high, lead, story, wrong, quote, plan, cut } = project;
  const index = PROJECTS.indexOf(project);
  const next = PROJECTS[index + 1];
  const on = next ?? PROJECTS[0];
  const top = high + 5;
  const wrongAndSaid = (
    <>
      <section>
        <Title as="h2">What went wrong</Title>
        <Paragraph>{wrong}</Paragraph>
      </section>
      {quote && (
        <section>
          <Title as="h2">What they say</Title>
          <blockquote>
            <Paragraph>“{quote.text}”</Paragraph>
            <Paragraph className="quiet">{quote.by}</Paragraph>
          </blockquote>
        </section>
      )}
    </>
  );
  return (
    <Container className="page building">
      <Link as={RouterLink} to="/" className="back">
        <Icon name="arrow-left" size="small" />
        <span>The street</span>
      </Link>
      <PageHead title={name} />
      <Front
        project={project}
        long={
          isPhone
            ? Math.max(wide * 1.12 + 6, top * 1.6)
            : Math.max(wide * 1.55, top * 3.1)
        }
        top={top}
      />
      <div className="story">
        <div>
          <Paragraph className="story-lead">{lead}</Paragraph>
          <Paragraph>{story}</Paragraph>
        </div>
        <Lines rows={rowsOf(project)} />
      </div>
      <div className="pair">
        <section>
          <Title as="h2">{plan.of ?? 'From above'}</Title>
          <PlanDrawing plan={plan} name={name} />
        </section>
        {cut ? (
          <section>
            <Title as="h2">Cut down the middle</Title>
            <Cut project={project} />
            <Paragraph className="quiet">{cut}</Paragraph>
          </section>
        ) : (
          <div className="stacked">{wrongAndSaid}</div>
        )}
      </div>
      {cut && <div className="pair">{wrongAndSaid}</div>}
      <Link as={RouterLink} to={`/buildings/${on.id}`} className="next">
        <span>
          <span className="quiet">
            {next ? 'Next door' : 'Back at the start of the street'}
          </span>
          <span className="is-sr-only">: </span>
          <strong>{on.name}</strong>
        </span>
        <Icon name="arrow-right" size="medium" />
      </Link>
    </Container>
  );
}
