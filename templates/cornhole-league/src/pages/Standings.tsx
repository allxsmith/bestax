import { useState } from 'react';
import {
  Cell,
  Grid,
  Icon,
  Paragraph,
  SegmentedControl,
  Title,
} from '@allxsmith/bestax-bulma';
import { BarChart } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import { SectionBox } from '../blocks/section-box';
import { DivisionTable } from '../composites/DivisionTable';
import { Page } from '../composites/Page';
import { PageHead } from '../composites/PageHead';
import { SEASON } from '../data/dates';
import { DIVISIONS, type Division } from '../data/league';
import { TABLES } from '../data/season';

const TIE_BREAKS = [
  { title: 'Most wins', text: 'Matches won decide the table.' },
  {
    title: 'Points difference',
    text: 'Then +/-: points scored less points against, over every game.',
  },
  {
    title: 'Head to head',
    text: 'Still level? Then the matches the two teams played each other.',
  },
];

/** Both divisions' final tables, one or both at a time, a chart of the points behind them, and how ties break. */
export function Standings() {
  const [shown, setShown] = useState<'both' | Division>('both');
  const divisions = DIVISIONS.filter(d => shown === 'both' || shown === d);
  const chart = divisions.flatMap(d =>
    TABLES[d].map(line => ({
      team: line.team.short,
      name: line.team.name,
      diff: line.diff,
    }))
  );
  return (
    <Page>
      <PageHead
        eyebrow={`${SEASON} · regular season final`}
        title="Standings"
        text="Ten weeks done. The top four in each division went on to the playoffs."
        actions={
          <SegmentedControl
            aria-label="Division"
            value={shown}
            onChange={value => setShown(value as 'both' | Division)}
          >
            <SegmentedControl.Segment value="both">
              Both divisions
            </SegmentedControl.Segment>
            {DIVISIONS.map(d => (
              <SegmentedControl.Segment key={d} value={d}>
                {d}
              </SegmentedControl.Segment>
            ))}
          </SegmentedControl>
        }
      />
      <Grid isFixed fixedCols={1} gap={5}>
        {divisions.map(d => (
          <Cell key={d}>
            <DivisionTable division={d} full />
          </Cell>
        ))}
        <Cell>
          <ChartPanel
            title="Points difference"
            note="Points scored less points against, over the ten weeks"
            icon="plus-minus"
          >
            <BarChart
              label="Points difference by team"
              description="Each team's points scored less points against over the regular season, in the order of the standings."
              data={chart}
              dataKey="team"
              series={[{ name: 'diff', label: 'Points difference' }]}
              type="diverging"
              height={260}
              hasLegend={false}
              showTable
            />
          </ChartPanel>
        </Cell>
        <Cell>
          <SectionBox title="How ties break" icon="scale-balanced">
            <Grid isFixed fixedCols={1} fixedColsTablet={3} gap={5}>
              {TIE_BREAKS.map((rule, k) => (
                <Cell key={rule.title}>
                  <Icon
                    size="medium"
                    radius="rounded"
                    bgColor="primary"
                    backgroundColorShade="soft"
                    textColor="primary"
                    colorShade="on-scheme"
                    textWeight="bold"
                    aria-hidden
                  >
                    {k + 1}
                  </Icon>
                  <Title as="h3" textSize="6" mt="2" mb="1">
                    {rule.title}
                  </Title>
                  <Paragraph textSize="7" textColor="grey">
                    {rule.text}
                  </Paragraph>
                </Cell>
              ))}
            </Grid>
          </SectionBox>
        </Cell>
      </Grid>
    </Page>
  );
}
