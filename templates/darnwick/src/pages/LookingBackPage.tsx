import {
  Container,
  EmptyState,
  Paragraph,
  Progress,
  Title,
} from '@allxsmith/bestax-bulma';
import { BarChart } from '@allxsmith/bestax-charts';
import { SEVERITIES, low, md, sum } from '../blocks/skelderby-world';
import { GuessedAndTook } from '../composites/GuessedAndTook';
import { Panel } from '../composites/Panel';
import { useDesk } from '../composites/desk';
import { useTitle } from '../composites/hooks';

export function LookingBackPage() {
  useTitle('Looking back');
  const {
    history: { weeks, found, fixes },
  } = useDesk();
  if (fixes.length === 0)
    return (
      <Container className="page-width">
        <EmptyState
          titleAs="h1"
          title="Nothing to look back on yet"
          description="Once a few fixes are finished, this says how the guesses held up."
          py="6"
        />
      </Container>
    );
  const late = fixes.filter(fix => fix.isLate).length;
  const over = fixes.filter(fix => fix.took > fix.guess).length;
  const off = Math.round(
    (sum(fixes.map(fix => fix.took)) / sum(fixes.map(fix => fix.guess)) - 1) *
      100
  );
  const byWeek = weeks.map((week, place) => ({
    week: md(week),
    found: found[place] ?? 0,
    fixed: fixes.filter(fix => fix.week === place).length,
  }));

  return (
    <Container className="page-width page-top">
      <Title as="h1" mb="4">
        {off === 0
          ? 'Our guesses are about right'
          : `Our guesses run ${Math.abs(off)}% ${off > 0 ? 'short' : 'long'}`}
      </Title>
      <Paragraph className="is-quiet page-lead">
        {fixes.length} fixes finished in {low(weeks.length)} weeks.{' '}
        {fixes.length - late} were in time and {late} weren’t.
      </Paragraph>
      <div className="pair is-even-top">
        <Panel
          title="Guessed, and what it took"
          lead={
            <span className="keys">
              <span className="with-mark">
                <span className="key-square is-late-fill" />
                Took longer, {over}
              </span>
              <span className="with-mark">
                <span className="key-square is-round" />
                On the guess or under, {fixes.length - over}
              </span>
            </span>
          }
        >
          <GuessedAndTook fixes={fixes} />
        </Panel>
        <div className="stacked">
          <Panel
            title="Found and fixed, by week"
            lead={
              <span className="keys">
                <span className="with-mark">
                  <span className="key-square is-ghost" />
                  Found, {sum(found)}
                </span>
                <span className="with-mark">
                  <span className="key-square" />
                  Fixed, {fixes.length}
                </span>
              </span>
            }
          >
            <BarChart
              label="Findings turned up and fixes done, by week"
              data={byWeek}
              dataKey="week"
              series={[
                {
                  name: 'found',
                  label: 'Found',
                  color: 'var(--darnwick-ghost)',
                },
                {
                  name: 'fixed',
                  label: 'Fixed',
                  color: 'var(--darnwick-thread)',
                },
              ]}
              height={270}
              xAxisProps={{ interval: 'equidistantPreserveStart' }}
              yAxisProps={{ width: 28, allowDecimals: false }}
              barProps={{ radius: [3, 3, 0, 0], maxBarSize: 14 }}
              chartProps={{ barGap: 2 }}
            />
          </Panel>
          <Panel title="In time, by severity">
            <ul className="lines">
              {SEVERITIES.map(severity => {
                const its = fixes.filter(fix => fix.severity === severity);
                const inTime = its.filter(fix => !fix.isLate).length;
                return (
                  <li key={severity} className="in-time-line">
                    <span>{severity}</span>
                    <Progress
                      value={inTime}
                      max={Math.max(1, its.length)}
                      aria-label={`${severity}, fixed in time`}
                      mb="0"
                    />
                    <strong>
                      {inTime} of {its.length}
                    </strong>
                  </li>
                );
              })}
            </ul>
          </Panel>
        </div>
      </div>
    </Container>
  );
}
