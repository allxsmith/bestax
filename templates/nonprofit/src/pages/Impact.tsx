import { useSearchParams, Link } from 'react-router';
import {
  Block,
  Button,
  Card,
  Cell,
  Column,
  Columns,
  Flex,
  Grid,
  Icon,
  Paragraph,
  Progress,
  Select,
  Span,
  Strong,
  Timeline,
  Title,
} from '@allxsmith/bestax-bulma';
import { BarChart, SunburstChart } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import { saveFile } from '../blocks/file-save';
import { Band } from '../blocks/marketing-kit';
import { TallCard } from '../composites/Cards';
import { PageIntro } from '../composites/PageIntro';
import { ToneTile } from '../composites/Tones';
import { MILESTONES, ORG, REPORTS, TREES_BY_YEAR, YEARS } from '../content';
import type { Spending, Year } from '../types';

/** A group's share of each dollar, the sum the ring draws it at. */
const shareOf = ({ parts }: Spending) =>
  parts.reduce((sum, part) => sum + part.share, 0);

/** A year's figures as a spreadsheet's rows. */
function yearCsv(year: Year) {
  const { figures, spending, income } = REPORTS[year];
  const quote = (cell: string) => `"${cell.replace(/"/g, '""')}"`;
  return [
    ['What', 'Figure'],
    ...figures.map(({ label, value }) => [label, value]),
    ...spending.flatMap(group => [
      [`Spent: ${group.label}`, `${shareOf(group)}%`],
      ...group.parts.map(part => [
        `Spent: ${group.label}, ${part.label}`,
        `${part.share}%`,
      ]),
    ]),
    ...income.map(({ label, share }) => [`From: ${label}`, `${share}%`]),
    ...TREES_BY_YEAR.filter(one => one.year <= year).map(one => [
      `Trees planted in ${one.year}`,
      String(one.trees),
    ]),
  ]
    .map(row => row.map(quote).join(','))
    .join('\n');
}

/** What a year's gifts planted and paid for, and where each dollar went. */
export function Impact() {
  const [params, setParams] = useSearchParams();
  const year = YEARS.find(one => one === params.get('year')) ?? YEARS[0];
  const { figures, spent, spending, income } = REPORTS[year];
  const trees = TREES_BY_YEAR.filter(one => one.year <= year);
  const [before, now] = trees.slice(-2);
  const growth = Math.round((now.trees / before.trees - 1) * 100);
  return (
    <>
      <PageIntro
        icon="chart-simple"
        crumb="Impact"
        title={`Our impact in ${year}`}
        text="What your gifts planted, restored and paid for, and where every dollar went."
        aside={
          <Select
            aria-label="Year"
            iconLeftName="calendar"
            value={year}
            onChange={event =>
              setParams(
                { year: event.target.value },
                { replace: true, preventScrollReset: true }
              )
            }
          >
            {YEARS.map(one => (
              <option key={one}>{one}</option>
            ))}
          </Select>
        }
      />
      <Band>
        <Grid
          isFixed
          fixedCols={1}
          fixedColsTablet={2}
          fixedColsDesktop={4}
          gap={5}
          mb="5"
        >
          {figures.map(({ icon, value, label, change }) => (
            <Cell key={label}>
              <TallCard>
                <ToneTile name={icon} small />
                <Title as="p" textSize="3" textWeight="bold" mt="3" mb="1">
                  {value}
                </Title>
                <Paragraph flexGrow="1" mb="3">
                  {label}
                </Paragraph>
                <Span
                  textColor="success"
                  colorShade="on-scheme"
                  textWeight="semibold"
                  textSize="7"
                >
                  {change}
                </Span>
              </TallCard>
            </Cell>
          ))}
        </Grid>
        <Columns isDesktop>
          <Column sizeDesktop="7">
            <ChartPanel
              fullHeight
              icon="tree"
              title="Trees planted each year"
              note="Street trees, creek bank and schoolyards together"
              figure={now.trees.toLocaleString('en-US')}
              figureLabel={`${growth}% more than ${before.year}`}
            >
              <BarChart
                label={`Trees planted each year, ${trees[0].year} to ${year}`}
                data={trees}
                dataKey="year"
                series={[{ name: 'trees', label: 'Trees', color: 'success' }]}
                valueFormatter={value => value.toLocaleString('en-US')}
                height={410}
              />
            </ChartPanel>
          </Column>
          <Column>
            <ChartPanel
              fullHeight
              icon="sack-dollar"
              title="Where each dollar goes"
              note={`Of $${spent} million spent in ${year}`}
              figure={`${shareOf(spending[0])}¢`}
              figureLabel="for trees, the creek and schools"
            >
              <SunburstChart
                label={`Where each dollar went in ${year}`}
                data={spending.map(({ label, color, parts }) => ({
                  name: label,
                  color,
                  children: parts.map(part => ({
                    name: part.label,
                    value: part.share,
                  })),
                }))}
                valueFormatter={value => `${value}%`}
                height={260}
              />
              <ul role="list">
                {spending.map(group => (
                  <li key={group.label}>
                    <Flex gap="1" mt="3">
                      {/* A background, since a text color is lighter than
                          the ring's in dark mode. */}
                      <Block
                        aria-hidden
                        bgColor={group.color}
                        radius="small"
                        alignSelf="flex-start"
                        flexShrink="0"
                        p="2"
                        mt="1"
                        mr="1"
                        mb="0"
                      />
                      <Block flexGrow="1" mb="0">
                        {group.label}
                        <Paragraph textSize="7">
                          {group.parts
                            .map(part => `${part.label} ${part.share}%`)
                            .join(', ')}
                        </Paragraph>
                      </Block>
                      <Strong>{shareOf(group)}%</Strong>
                    </Flex>
                  </li>
                ))}
              </ul>
            </ChartPanel>
          </Column>
        </Columns>
        <Columns isDesktop>
          <Column sizeDesktop="5">
            <Card fullHeight>
              <Card.Content>
                <Title as="h2" textSize="5" textWeight="semibold" mb="4">
                  Where the money comes from
                </Title>
                {income.map(({ label, share }, index) => (
                  <Block key={label} mb="4">
                    <Flex justifyContent="space-between" gap="1" mb="1">
                      <span id={`income-${index}`}>{label}</span>
                      <Strong>{share}%</Strong>
                    </Flex>
                    <Progress
                      color="primary"
                      size="small"
                      value={share}
                      max={100}
                      aria-labelledby={`income-${index}`}
                    />
                  </Block>
                ))}
                <Button
                  isFullwidth
                  mt="5"
                  onClick={() =>
                    saveFile(`rootward-${year}.csv`, yearCsv(year), 'text/csv')
                  }
                >
                  <Icon name="download" />
                  <span>Save {year} as a spreadsheet</span>
                </Button>
                <Paragraph textSize="7" mt="3">
                  {ORG.name} is a registered 501(c)(3) nonprofit, EIN {ORG.ein}.
                  The audit and the tax return are at the office, and yours for
                  the asking.
                </Paragraph>
              </Card.Content>
            </Card>
          </Column>
          <Column>
            <Card fullHeight>
              <Card.Content>
                <Title as="h2" textSize="5" textWeight="semibold" mb="4">
                  Twelve years on the creek
                </Title>
                <Timeline color="success" titleAs="h3">
                  {MILESTONES.map(({ year: when, title, text }) => (
                    <Timeline.Item
                      key={when}
                      title={title}
                      time={when}
                      dateTime={when}
                    >
                      {text}
                    </Timeline.Item>
                  ))}
                </Timeline>
              </Card.Content>
            </Card>
          </Column>
        </Columns>
        <Block
          bgColor="success"
          backgroundColorShade="soft"
          radius="large"
          textAlign="centered"
          p="6"
          mt="5"
        >
          <Title as="h2" textSize="4" textWeight="bold" mb="4">
            Help us plant the next 3,310
          </Title>
          <Button as={Link} to="/donate" color="primary" size="medium">
            <Icon name="heart" />
            <span>Donate</span>
          </Button>
        </Block>
      </Band>
    </>
  );
}
