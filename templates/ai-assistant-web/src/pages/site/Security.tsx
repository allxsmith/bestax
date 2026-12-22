import {
  Box,
  Center,
  Column,
  Columns,
  IconText,
  Message,
  Paragraph,
  ScrollArea,
  Span,
  Stack,
  Stat,
  Stats,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tooltip,
  Tr,
  Badge,
} from '@allxsmith/bestax-bulma';
import { AreaChart, LineChart } from '@allxsmith/bestax-charts';
import { Band, SectionHead } from '../../blocks/marketing-kit';
import { ChartNote, ChartPanel } from '../../blocks/chart-panel';
import { FeatureGrid } from '../../blocks/feature-grid';
import { PageHead } from '../../composites/site/PageHead.tsx';
import { KEPT, SECURITY_CARDS, UPTIME } from '../../site/content.ts';

const average =
  UPTIME.reduce((sum, week) => sum + week.uptime, 0) / UPTIME.length;

export function Security() {
  return (
    <>
      <PageHead
        icon="shield-halved"
        eyebrow="Security and privacy"
        title="Private by default"
        text="What we keep, why we keep it, and how you delete it."
      />

      <Band>
        <Stack gap="6">
          <Message color="warning" title="Sample text for a template">
            Skimstone is invented. Replace this page with your own practices
            before you publish.
          </Message>
          <FeatureGrid features={SECURITY_CARDS} headingLevel="h2" />
        </Stack>
      </Band>

      <Band tone="muted" aria-labelledby="kept-title">
        <SectionHead
          id="kept-title"
          icon="box-archive"
          eyebrow="Your data"
          title="What we keep"
          text="Four kinds of thing, each for one reason."
        />
        <Box p="0" overflow="hidden">
          <ScrollArea orientation="horizontal" aria-label="What we keep">
            <Table isFullwidth mb="0">
              <Thead>
                <Tr>
                  <Th>What</Th>
                  <Th>Why</Th>
                  <Th>How long</Th>
                </Tr>
              </Thead>
              <Tbody>
                {KEPT.map(row => (
                  <Tr key={row.what}>
                    <Th>
                      <IconText
                        iconProps={{
                          name: row.icon,
                          textColor: 'primary',
                          colorShade: 'on-scheme',
                        }}
                        display="inline-flex"
                        flexWrap="nowrap"
                      >
                        <Span>{row.what}</Span>
                      </IconText>
                    </Th>
                    <Td>{row.why}</Td>
                    <Td>
                      <Tooltip label={row.tip} dashed multiline>
                        <Span tabIndex={0}>{row.howLong}</Span>
                      </Tooltip>
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </ScrollArea>
        </Box>
      </Band>

      <Band aria-labelledby="status-title">
        <SectionHead
          id="status-title"
          icon="heart-pulse"
          eyebrow="Status"
          title="Up, and answering quickly"
          text="The last twelve weeks, measured from outside our own network."
        />
        <Box>
          <Center gap="2" mb="4">
            <Badge dot color="success" pulse />
            <Span textWeight="semibold">Everything is running normally</Span>
          </Center>
          <Stats>
            <Stat
              label="Uptime, 12 weeks"
              value={average / 100}
              format={{ style: 'percent', maximumFractionDigits: 2 }}
              locale="en-US"
            />
            <Stat
              label="To the first word"
              value={UPTIME[UPTIME.length - 1].response}
              format={{ style: 'unit', unit: 'second', unitDisplay: 'short' }}
              locale="en-US"
              description="median, last week"
            />
            <Stat label="Incidents" value={1} description="Nov 4, 9 minutes" />
          </Stats>
        </Box>
        <Columns>
          <Column>
            <ChartPanel
              icon="signal"
              title="Uptime by week"
              note="Percent of minutes answering"
              level="h3"
            >
              <AreaChart
                label="Uptime each week for twelve weeks, in percent"
                data={UPTIME}
                dataKey="week"
                series={[{ name: 'uptime', label: 'Uptime', color: 'success' }]}
                unit="%"
                yAxisProps={{ domain: [99.8, 100] }}
                hasGradient
                height={260}
              />
              <ChartNote>
                The axis starts at 99.8%, so the dip in the week of Nov 2 is 9
                minutes.
              </ChartNote>
            </ChartPanel>
          </Column>
          <Column>
            <ChartPanel
              icon="stopwatch"
              title="Time to the first word"
              note="Seconds, median of each week"
              level="h3"
            >
              <LineChart
                label="Median seconds to the first word of a reply, each week for twelve weeks"
                data={UPTIME}
                dataKey="week"
                series={[
                  { name: 'response', label: 'First word', color: 'primary' },
                ]}
                unit=" s"
                height={260}
              />
              <ChartNote>Invented figures for a template.</ChartNote>
            </ChartPanel>
          </Column>
        </Columns>
        <Paragraph textSize="7" textColor="grey" textAlign="centered">
          Found a problem? Write to security@skimstone.example.
        </Paragraph>
      </Band>
    </>
  );
}
