import { useState } from 'react';
import {
  Block,
  Column,
  Columns,
  Container,
  Paragraph,
  Section,
  SegmentedControl,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from '@allxsmith/bestax-bulma';
import { LineChart } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import { Callout, StatusTag, dollars } from '../blocks/fintech-kit';
import { SectionBox } from '../blocks/section-box';
import { Fees } from '../composites/Fees';
import { PageOpener } from '../composites/PageOpener';
import {
  AS_OF,
  CARD_FEES,
  FEES,
  PAID,
  RATE_YEAR,
  percent,
} from '../data/rates';
import { LINEUP } from '../data/seed';

const SHOWN = {
  paid: {
    label: 'Paid to you',
    chart: 'What savings and a 12-month certificate paid, by month',
    series: [
      { name: 'savings', label: 'Savings', color: 'success' },
      {
        name: 'certificate',
        label: '12-month certificate',
        color: 'primary',
        strokeDasharray: '6 4',
      },
    ],
  },
  charged: {
    label: 'Charged to you',
    chart: 'The purchase APR on each card, by month',
    series: [
      { name: 'everyday', label: 'Everyday card', color: 'primary' },
      {
        name: 'travel',
        label: 'Travel card',
        color: 'warning',
        strokeDasharray: '6 4',
      },
      {
        name: 'starter',
        label: 'Starter card',
        color: 'success',
        strokeDasharray: '2 3',
      },
    ],
  },
} as const;

/** A small table whose first column is each row's heading. */
function RateTable({
  label,
  heads,
  rows,
}: {
  label: string;
  heads: [string, string, string];
  rows: [string, string, string][];
}) {
  return (
    <Table isFullwidth aria-label={label} mb="0">
      <Thead>
        <Tr>
          {heads.map((head, k) => (
            <Th
              key={head}
              scope="col"
              textAlign={k ? 'right' : undefined}
              px={k === 1 ? '2' : '4'}
            >
              {head}
            </Th>
          ))}
        </Tr>
      </Thead>
      <Tbody>
        {rows.map(([name, second, rate]) => (
          <Tr key={name}>
            <Th scope="row" textWeight="normal" px="4">
              {name}
            </Th>
            <Td textAlign="right" px="2">
              {second}
            </Td>
            <Td textAlign="right" textWeight="semibold" px="4">
              {rate}
            </Td>
          </Tr>
        ))}
      </Tbody>
    </Table>
  );
}

export function Rates() {
  const [side, setSide] = useState<keyof typeof SHOWN>('paid');
  const shown = SHOWN[side];
  return (
    <Section>
      <Container>
        <PageOpener
          icon="percent"
          eyebrow="Rates and fees"
          title="Every rate on one page"
          text={`As of ${AS_OF}: what we pay you, what we charge you, and how both moved this year.`}
          tag={
            <StatusTag color="warning" icon="flask">
              Demo rates
            </StatusTag>
          }
        />
        <Columns isMultiline>
          <Column sizeDesktop="half">
            <SectionBox
              id="paid"
              icon="piggy-bank"
              title="What we pay you"
              note="APY, a year's rate with interest on the interest"
              flush
              pb="3"
              style={{ height: '100%' }}
            >
              <RateTable
                label="What each account pays"
                heads={['Account', 'From', 'APY']}
                rows={PAID.map(({ name, from, apy }) => [
                  name,
                  dollars(from),
                  percent(apy),
                ])}
              />
            </SectionBox>
          </Column>
          <Column sizeDesktop="half">
            <SectionBox
              icon="credit-card"
              title="What we charge you"
              note="Purchase APR on what you don't pay back, variable"
              flush
              pb="3"
              style={{ height: '100%' }}
            >
              <RateTable
                label="What each card charges"
                heads={['Card', 'A year', 'APR']}
                rows={LINEUP.map(({ name, fee, apr }) => [
                  name,
                  dollars(fee),
                  apr,
                ])}
              />
              <Block px="4" pt="4">
                <Callout icon="circle-info" title="APY and APR aren't the same">
                  <Paragraph>
                    APY counts the interest your interest earns. APR is the
                    plain yearly rate on what you owe.
                  </Paragraph>
                </Callout>
              </Block>
            </SectionBox>
          </Column>
          <Column size="full">
            <ChartPanel
              icon="chart-line"
              title="How they've moved"
              note="This year, month by month"
              actions={
                <SegmentedControl
                  aria-label="Which rates"
                  size="small"
                  value={side}
                  onChange={value => setSide(value as keyof typeof SHOWN)}
                >
                  {Object.entries(SHOWN).map(([value, { label }]) => (
                    <SegmentedControl.Segment key={value} value={value}>
                      {label}
                    </SegmentedControl.Segment>
                  ))}
                </SegmentedControl>
              }
            >
              <LineChart
                key={side}
                label={shown.chart}
                data={RATE_YEAR}
                dataKey="month"
                series={[...shown.series]}
                valueFormatter={percent}
                yAxisProps={{ domain: ['dataMin - 0.2', 'dataMax + 0.2'] }}
                hasLegend
                height={280}
              />
            </ChartPanel>
          </Column>
          <Column sizeDesktop="half" id="fees">
            <SectionBox
              icon="scale-balanced"
              title="Checking and savings fees"
              style={{ height: '100%' }}
            >
              <Fees fees={FEES} />
            </SectionBox>
          </Column>
          <Column sizeDesktop="half">
            <SectionBox
              icon="receipt"
              title="Everyday card fees"
              style={{ height: '100%' }}
            >
              <Fees fees={CARD_FEES} />
            </SectionBox>
          </Column>
        </Columns>
        <Paragraph textSize="7" textColor="grey" mt="4">
          Invented for the demo. Nothing here is an offer.
        </Paragraph>
      </Container>
    </Section>
  );
}
