import { Icon, Paragraph, Title } from '@allxsmith/bestax-bulma';
import { low, md, s, sum } from '../blocks/skelderby-world';
import { useTitle } from '../composites/hooks.ts';
import { Fen } from '../fen/Fen.tsx';
import { useGapmarsh } from '../gapmarsh.tsx';
import type { Point } from '../inventory.ts';
import { inOrder } from '../walk.ts';

/** Who closes it, how long it takes and by when. */
const ByWhom = ({ point: { team, hours, finding } }: { point: Point }) => (
  <p className="is-quiet">
    {team}, about {hours} hours.{' '}
    {finding ? (
      <>
        <span className="is-whole">{finding.id},</span>{' '}
        <span className="is-whole">due {md(finding.due)}.</span>
      </>
    ) : (
      'Not a finding yet, so Darnwick has no hours for it.'
    )}
  </p>
);

/** The fewest gates that leave no way in, the one that cuts the most first. */
export function First() {
  useTitle('What to close first');
  const { places, ways, points, asItIs } = useGapmarsh();
  const steps = inOrder({ places, ways }, points);
  const chosen = steps.map(({ point }) => point);
  const rest = points.filter(point => !chosen.includes(point));
  const left = steps.at(-1)?.after ?? asItIs.routes.length;
  const count = low(steps.length);
  return (
    <div className="wrap page">
      <Title as="h1" className="heading-1">
        {left
          ? `Close ${count}, and ${left} ${s(left, 'way')} in ${s(left, 'is', 'are')} left`
          : steps.length
            ? `Close ${count}, and nothing drawn leads to the data`
            : 'Nothing drawn leads to the data'}
      </Title>
      {steps.length > 0 && (
        <Paragraph className="lead is-quiet" mb="0">
          About {sum(chosen.map(({ hours }) => hours))} hours of work. Each step
          is the gate that cuts the most of what’s left.
        </Paragraph>
      )}
      <ol className="steps">
        {steps.map(({ point, before, after }, at) => (
          <li key={point.id} className="step">
            <div className="step-what">
              <span className="step-number" aria-hidden="true">
                {at + 1}
              </span>
              <div>
                <Title as="h2" className="heading-2">
                  {point.name}
                </Title>
                <p className="lead">{point.fix}</p>
                <ByWhom point={point} />
                <p className="step-count">
                  <strong>{before}</strong>
                  <Icon name="arrow-right" size="small" ariaLabel="to" />
                  <strong>{after}</strong>
                  <span>{s(after, 'way')} in left</span>
                </p>
              </div>
            </div>
            <div className="step-map">
              <Fen closed={chosen.slice(0, at + 1)} isSmall />
            </div>
          </li>
        ))}
      </ol>
      {rest.length > 0 && (
        <section className="part">
          <Title as="h2" className="heading-2">
            Still worth closing
          </Title>
          {steps.length > 0 && !left && (
            <Paragraph className="is-quiet measure" mb="0">
              With {s(steps.length, 'that one', `those ${count}`)} closed,{' '}
              {s(rest.length, 'this leads', 'these lead')} to no data.{' '}
              {s(
                rest.length,
                'It’s still an open door, with a due date.',
                'They’re still open doors, with due dates.'
              )}
            </Paragraph>
          )}
          <ul className="columns-3">
            {rest.map(({ id, name, fix, team, finding }) => (
              <li key={id}>
                <Title as="h3" className="heading-3">
                  {name}
                </Title>
                <p>{fix}</p>
                <p className="is-quiet">
                  {finding
                    ? `${finding.id}, ${team}, due ${md(finding.due)}`
                    : team}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
