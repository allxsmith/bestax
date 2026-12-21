import { Link } from 'react-router';
import {
  Box,
  Button,
  Buttons,
  Code,
  CodeBlock,
  Column,
  Columns,
  CopyButton,
  Flex,
  Icon,
  Kbd,
  Media,
  Paragraph,
  Pre,
  ScrollArea,
  Span,
  Stack,
  Strong,
  Table,
  Tabs,
  Tbody,
  Td,
  Th,
  Thead,
  Title,
  Tr,
} from '@allxsmith/bestax-bulma';
import { BarChart, LineChart } from '@allxsmith/bestax-charts';
import { Band, IconTile, SectionHead } from '../../blocks/marketing-kit';
import { ChartNote, ChartPanel } from '../../blocks/chart-panel';
import { PageHead } from '../../composites/site/PageHead.tsx';
import {
  API_INSTALL,
  API_LATENCY,
  API_POINTS,
  API_PRICES,
  API_SAMPLES,
  SIGN_UP,
} from '../../site/content.ts';

const dollars = (value: number) => `$${value.toFixed(2)}`;

const MODELS = [
  { name: 'ripple', label: 'Ripple', color: 'info' },
  { name: 'current', label: 'Current', color: 'primary' },
  { name: 'headwater', label: 'Headwater', color: 'warning' },
] as const;

export function Developers() {
  return (
    <>
      <PageHead
        icon="code"
        eyebrow="API"
        title="Build on the same models"
        text="Ripple, Current and Headwater, with their thinking, from your own code. Pay for what you send."
      >
        <Buttons isCentered mb="0">
          <Button as={Link} to={SIGN_UP} color="primary">
            <Icon name="key" />
            <span>Get an API key</span>
          </Button>
          <Button as={Link} to="/help">
            <Icon name="book" />
            <span>Read the docs</span>
          </Button>
        </Buttons>
      </PageHead>

      <Band aria-labelledby="request-title">
        <Columns gap="6">
          <Column size="two-fifths">
            <Title as="h2" id="request-title" textSize="3">
              One request, one reply
            </Title>
            <Paragraph textSize="5" mb="5">
              Send messages, get a reply and, if you ask for it, the thinking
              that led there. Stream it with <Code>stream: true</Code>.
            </Paragraph>
            <Stack gap="4" mb="5">
              {API_POINTS.map(point => (
                <Media key={point.title} display="flex" alignItems="center">
                  <Media.Left>
                    <IconTile name={point.icon} />
                  </Media.Left>
                  <Media.Content>
                    <Strong display="block">{point.title}</Strong>
                    <Span textColor="grey">{point.text}</Span>
                  </Media.Content>
                </Media>
              ))}
            </Stack>
            <Paragraph textSize="7" textColor="grey" mb="2">
              Start with the package:
            </Paragraph>
            <Flex alignItems="stretch" gap="2" mb="3">
              <Pre p="3" mb="0" style={{ flex: 1, minWidth: 0 }}>
                <Code>{API_INSTALL}</Code>
              </Pre>
              <CopyButton value={API_INSTALL} showLabel={false} />
            </Flex>
            <Paragraph textSize="7" textColor="grey">
              In the docs, press <Kbd>/</Kbd> to search and <Kbd>G</Kbd> then{' '}
              <Kbd>K</Kbd> to open your keys.
            </Paragraph>
          </Column>
          <Column style={{ minWidth: 0 }}>
            <Tabs boxed aria-label="Language">
              <Tabs.List>
                {API_SAMPLES.map((sample, k) => (
                  <Tabs.Tab key={sample.label} index={k}>
                    {sample.label}
                  </Tabs.Tab>
                ))}
              </Tabs.List>
              <Tabs.Content>
                {API_SAMPLES.map((sample, k) => (
                  <Tabs.Content.Item key={sample.label} index={k}>
                    <CodeBlock
                      code={sample.code}
                      language={sample.language}
                      title={sample.title}
                      showLineNumbers
                    />
                  </Tabs.Content.Item>
                ))}
              </Tabs.Content>
            </Tabs>
          </Column>
        </Columns>
      </Band>

      <Band tone="muted" aria-labelledby="prices-title">
        <SectionHead
          id="prices-title"
          icon="coins"
          eyebrow="Prices"
          title="Pay per million tokens"
          text="About 750,000 words in, or out. Thinking is billed as output."
        />
        <Columns>
          <Column size="three-fifths">
            <Box p="0" overflow="hidden">
              <ScrollArea orientation="horizontal" aria-label="API prices">
                <Table isFullwidth isHoverable mb="0">
                  <Thead>
                    <Tr>
                      <Th>Model</Th>
                      <Th>Best for</Th>
                      <Th isAligned="right">Input</Th>
                      <Th isAligned="right">Output</Th>
                      <Th isAligned="right">Context</Th>
                    </Tr>
                  </Thead>
                  <Tbody>
                    {API_PRICES.map(row => (
                      <Tr key={row.model}>
                        <Th>{row.model}</Th>
                        <Td>{row.best}</Td>
                        <Td isAligned="right">{dollars(row.input)}</Td>
                        <Td isAligned="right">{dollars(row.output)}</Td>
                        <Td isAligned="right">{row.context}</Td>
                      </Tr>
                    ))}
                  </Tbody>
                </Table>
              </ScrollArea>
            </Box>
            <Paragraph textSize="7" textColor="grey">
              Invented prices for a template. Every new key gets $5 of test
              credit.
            </Paragraph>
          </Column>
          <Column>
            <ChartPanel
              icon="coins"
              title="Price by model"
              note="Dollars per million tokens"
              level="h3"
            >
              <BarChart
                label="Price per million tokens, input and output, by model"
                data={API_PRICES}
                dataKey="model"
                series={[
                  { name: 'input', label: 'Input', color: 'info' },
                  { name: 'output', label: 'Output', color: 'primary' },
                ]}
                valueFormatter={value => dollars(Number(value))}
                yAxisLabel="Dollars"
                hasLegend
                height={260}
              />
            </ChartPanel>
          </Column>
        </Columns>
      </Band>

      <Band aria-labelledby="speed-title">
        <SectionHead
          id="speed-title"
          icon="gauge-high"
          eyebrow="Speed"
          title="How soon the first word arrives"
          text="The median of each day last week, measured from our own servers."
        />
        <ChartPanel
          icon="stopwatch"
          title="Time to the first word"
          note="Seconds, by model, last 7 days"
          level="h3"
          figure="0.70 s"
          figureLabel="Current, median of the week"
        >
          <LineChart
            label="Median seconds to the first word of a reply, by model, each day last week"
            data={API_LATENCY}
            dataKey="day"
            series={[...MODELS]}
            unit=" s"
            yAxisLabel="Seconds"
            hasLegend
            height={300}
          />
          <ChartNote>Invented figures for a template.</ChartNote>
        </ChartPanel>
      </Band>
    </>
  );
}
