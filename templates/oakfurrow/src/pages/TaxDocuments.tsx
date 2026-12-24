import { useState } from 'react';
import { useLoaderData } from 'react-router';
import {
  Block,
  Box,
  Button,
  Column,
  Columns,
  Icon,
  Paragraph,
  SegmentedControl,
  Span,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from '@allxsmith/bestax-bulma';
import { BarChart } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import { saveFile } from '../blocks/file-save';
import {
  Callout,
  Figure,
  PageHeader,
  StatusTag,
  money,
} from '../blocks/fintech-kit';
import { SectionBox } from '../blocks/section-box';
import { brokerApi } from '../api';
import {
  PAPERS,
  byQuarter,
  costOf,
  dividendsOf,
  soldFor,
  type TaxYear,
} from '../data/tax';

export async function taxLoader() {
  return brokerApi.tax();
}

const Status = ({ isOpen }: { isOpen: boolean }) =>
  isOpen ? (
    <StatusTag color="warning">So far</StatusTag>
  ) : (
    <StatusTag color="success">Final</StatusTag>
  );

/** What the account sold, was paid and earned, a year at a time. */
export function TaxDocuments() {
  const { years } = useLoaderData<typeof taxLoader>();
  const [shown, setShown] = useState(String(years[0].year));
  const year = years.find(one => String(one.year) === shown) ?? years[0];
  const sold = soldFor(year);
  const cost = costOf(year);
  const gain = Math.round((sold - cost) * 100) / 100;
  return (
    <>
      <PageHeader
        title="Tax documents"
        description="What the demo account made, year by year."
        actions={
          <SegmentedControl
            aria-label="Year"
            size="small"
            value={shown}
            onChange={setShown}
          >
            {[...years].reverse().map(({ year: one }) => (
              <SegmentedControl.Segment key={one} value={String(one)}>
                {one}
              </SegmentedControl.Segment>
            ))}
          </SegmentedControl>
        }
      />
      <Callout color="warning" icon="flask" title="Nothing here is a tax form">
        The figures are invented, and no tax office would take them. Don&apos;t
        file any of this.
      </Callout>
      <Box>
        <Columns isMobile isMultiline>
          {(
            [
              ['Sold for', money(sold)],
              ['It had cost', money(cost)],
              [gain < 0 ? 'Loss' : 'Gain', money(Math.abs(gain))],
              ['Dividends', money(dividendsOf(year))],
            ] as const
          ).map(([label, value]) => (
            <Column key={label} sizeMobile="half">
              <Figure label={label} value={value} size="4" />
            </Column>
          ))}
        </Columns>
      </Box>
      <Columns>
        <Column sizeDesktop="7">
          <Papers year={year} />
        </Column>
        <Column sizeDesktop="5">
          <Dividends year={year} />
        </Column>
      </Columns>
    </>
  );
}

function Papers({ year }: { year: TaxYear }) {
  return (
    <SectionBox
      icon="folder-open"
      title={`Documents for ${year.year}`}
      note={
        year.isOpen
          ? 'These can still change, so each says where it stands today'
          : 'The year is over, and these are final'
      }
      flush
      overflow="hidden"
      pb="3"
    >
      <Table
        isResponsive
        isFullwidth
        aria-label={`Documents for ${year.year}`}
        mb="0"
      >
        <Thead>
          <Tr>
            <Th scope="col">Document</Th>
            <Th scope="col" displayMobile="none">
              Status
            </Th>
            <Th scope="col">
              <Span visibility="sr-only">Save</Span>
            </Th>
          </Tr>
        </Thead>
        <Tbody>
          {PAPERS.map(({ id, title, text, count, csv }) => (
            <Tr key={id}>
              <Th scope="row">
                {title}
                <Paragraph textSize="7" textWeight="normal" textColor="grey">
                  {count(year) ? text : `None in ${year.year}`}
                </Paragraph>
                <Block mt="1" mb="0" displayTablet="none">
                  <Status isOpen={year.isOpen} />
                </Block>
              </Th>
              <Td isVcentered displayMobile="none">
                <Status isOpen={year.isOpen} />
              </Td>
              <Td isVcentered textAlign="right">
                <Button
                  size="small"
                  aria-label={`Save ${title}, ${year.year}, as CSV`}
                  disabled={!count(year)}
                  onClick={() =>
                    saveFile(
                      `oakfurrow-${year.year}-${id}.csv`,
                      csv(year),
                      'text/csv'
                    )
                  }
                >
                  <Icon name="download" />
                  <Span>CSV</Span>
                </Button>
              </Td>
            </Tr>
          ))}
        </Tbody>
      </Table>
    </SectionBox>
  );
}

function Dividends({ year }: { year: TaxYear }) {
  return (
    <ChartPanel
      icon="chart-column"
      title="Dividends by quarter"
      note={`${year.year}, in demo dollars`}
      style={{ height: '100%' }}
    >
      {year.dividends.length ? (
        <BarChart
          label={`Dividends by quarter, ${year.year}`}
          data={byQuarter(year)}
          dataKey="quarter"
          series={[{ name: 'paid', label: 'Dividends', color: 'primary' }]}
          hasLegend={false}
          grid="horizontal"
          showLabels
          valueFormatter={value => money(value)}
          yAxisProps={{ width: 64 }}
          height={240}
        />
      ) : (
        <Paragraph textColor="grey">None paid in {year.year}.</Paragraph>
      )}
    </ChartPanel>
  );
}
