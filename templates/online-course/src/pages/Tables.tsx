import { useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  Block,
  Button,
  Flex,
  Icon,
  Paragraph,
  SegmentedControl,
  Select,
  Table,
  Title,
} from '@allxsmith/bestax-bulma';
import { Page } from '../composites/Page';
import { clock, crossing, latitude, sunOn } from '../sun';

const MONTHS = Array.from({ length: 12 }, (_, month) =>
  new Date(2026, month, 1).toLocaleDateString('en-US', { month: 'long' })
);

function SunTable({ year, month }: { year: number; month: number }) {
  const days = new Date(year, month, 0).getDate();
  return (
    <>
      <Title as="h2" textSize="4">
        The sun in {MONTHS[month - 1]} {year}
      </Title>
      <Table isFullwidth isStriped isNarrow className="noon-sheet">
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">The sun’s place</th>
            <th scope="col">Noon in Greenwich</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: days }, (_, i) => (
            <tr key={i}>
              <th scope="row">{i + 1}</th>
              <td>{latitude(sunOn(year, month, i + 1).place)}</td>
              <td>{clock(crossing(year, month, i + 1))}</td>
            </tr>
          ))}
        </tbody>
      </Table>
      <Paragraph textSize="7" mt="4">
        Worked out for 12:00 in Greenwich, to about a minute of arc. They’re for
        practice: at sea, use this year’s almanac.
      </Paragraph>
    </>
  );
}

const LINES = [
  ['Date and place', ''],
  ['What the sextant read', ''],
  ['Index error: on the arc, off', '±'],
  ['Your height above the water', '−'],
  ['The middle of the sun, and the air', '+'],
  ['The sun’s height, corrected', '='],
  ['Overhead', '90° 00.0′'],
  ['Take away the sun’s height', '−'],
  ['The sun’s distance from overhead', '='],
  ['The sun’s place, from the table', '±'],
  ['Your latitude', '='],
];

function Worksheet() {
  return (
    <>
      <Title as="h2" textSize="4">
        A noon sight
      </Title>
      <Table isFullwidth isBordered className="noon-blank">
        <tbody>
          {LINES.map(([label, sign]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{sign}</td>
            </tr>
          ))}
        </tbody>
      </Table>
      <Paragraph mt="4">
        Same side of the equator, add. Different sides, take away. Looking at
        the sun toward your own pole, take your distance from the sun’s place.
      </Paragraph>
    </>
  );
}

/** The sun's place for each day, and a blank worksheet, both to print. */
export function Tables() {
  const [params, setParams] = useSearchParams();
  const sheet = params.get('sheet') === 'worksheet' ? 'worksheet' : 'sun';
  const [today] = useState(() => new Date());
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);
  return (
    <Page
      title="Tables and worksheet"
      text="Print them once and keep them with your pencil."
      aside={
        <Button color="primary" onClick={() => window.print()}>
          <Icon name="print" />
          <span>Print this page</span>
        </Button>
      }
    >
      <Flex
        flexWrap="wrap"
        gap="4"
        alignItems="flex-end"
        mb="5"
        className="noon-no-print"
      >
        <SegmentedControl
          aria-label="Which page"
          color="primary"
          value={sheet}
          onChange={value =>
            setParams(value === 'worksheet' ? { sheet: value } : {}, {
              replace: true,
              preventScrollReset: true,
            })
          }
        >
          <SegmentedControl.Segment value="sun">
            The sun
          </SegmentedControl.Segment>
          <SegmentedControl.Segment value="worksheet">
            Worksheet
          </SegmentedControl.Segment>
        </SegmentedControl>
        {sheet === 'sun' && (
          <>
            <Select
              label="Month"
              value={month}
              onChange={event => setMonth(Number(event.target.value))}
            >
              {MONTHS.map((name, i) => (
                <option key={name} value={i + 1}>
                  {name}
                </option>
              ))}
            </Select>
            <Select
              label="Year"
              value={year}
              onChange={event => setYear(Number(event.target.value))}
            >
              {[0, 1].map(more => (
                <option key={more} value={today.getFullYear() + more}>
                  {today.getFullYear() + more}
                </option>
              ))}
            </Select>
          </>
        )}
      </Flex>
      <Block className="noon-print">
        {sheet === 'sun' ? (
          <SunTable year={year} month={month} />
        ) : (
          <Worksheet />
        )}
      </Block>
    </Page>
  );
}
