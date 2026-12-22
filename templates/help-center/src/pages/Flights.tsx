import { Fragment, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import {
  Box,
  Container,
  EmptyState,
  Icon,
  Input,
  Paragraph,
  Section,
  Span,
  SubTitle,
  Table,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { LineChart } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import { Trail } from '../composites/Trail';
import { useTitle } from '../composites/useTitle';
import { FLIGHTS, ON_TIME, type Flight } from '../content';

const COLORS = {
  'On time': 'success',
  Boarding: 'info',
  Landed: undefined,
  Delayed: 'warning',
  Cancelled: 'danger',
} as const satisfies Record<Flight['status'], string | undefined>;

/** Today's flights, narrowed by a number or a city, and how the weeks went. */
export function Flights() {
  useTitle('Flight status');
  const { key } = useLocation();
  const [params] = useSearchParams();
  const asked = params.get('q') ?? '';
  const [query, setQuery] = useState(asked);
  // A link here, or Back, starts again from the flight in the address.
  const [arrived, setArrived] = useState(key);
  if (key !== arrived) {
    setArrived(key);
    setQuery(asked);
  }
  // "SF214" and "214" find "SF 214" too.
  const words = query.toLowerCase().replace(/\s+/g, '');
  const flights = FLIGHTS.filter(flight =>
    [flight.number, flight.from, flight.to].some(text =>
      text.toLowerCase().replace(/\s+/g, '').includes(words)
    )
  );
  return (
    <Section>
      <Container>
        <Trail here="Flight status" />
        <Title as="h1" textSize="2" textSizeMobile="3" mb="3">
          Flight status
        </Title>
        <SubTitle as="p" textSize="5">
          Today’s flights, December 12, in each city’s own time.
        </SubTitle>
        <Input
          type="search"
          label="Flight or city"
          placeholder="SF 214 or Northvale"
          iconLeftName="magnifying-glass"
          value={query}
          onChange={event => setQuery(event.target.value)}
        />
        <Box my="5" className="flights">
          {flights.length ? (
            <Table isResponsive isFullwidth aria-label="Today’s flights">
              <Table.Thead>
                <Table.Tr>
                  {[
                    'Flight',
                    'Status',
                    'From',
                    'To',
                    'Leaves',
                    'Lands',
                    'Gate',
                  ].map(column => (
                    <Table.Th key={column} scope="col">
                      {column}
                    </Table.Th>
                  ))}
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {flights.map(flight => (
                  <Fragment key={flight.number}>
                    <Table.Tr className={flight.note && 'has-note'}>
                      <Table.Th scope="row">
                        {flight.number.replace(' ', '\u00a0')}
                      </Table.Th>
                      <Table.Td>
                        <Tag color={COLORS[flight.status]}>{flight.status}</Tag>
                      </Table.Td>
                      <Table.Td>{flight.from}</Table.Td>
                      <Table.Td>{flight.to}</Table.Td>
                      <Table.Td>{flight.departs}</Table.Td>
                      <Table.Td>{flight.arrives}</Table.Td>
                      <Table.Td>{flight.gate}</Table.Td>
                    </Table.Tr>
                    {flight.note && (
                      <Table.Tr>
                        <Table.Td colSpan={7}>
                          <Span className="flight-note" textSize="7">
                            {flight.note}
                          </Span>
                        </Table.Td>
                      </Table.Tr>
                    )}
                  </Fragment>
                ))}
              </Table.Tbody>
            </Table>
          ) : (
            <EmptyState
              icon={<Icon name="plane-slash" />}
              title={`No flight today for “${query}”`}
              titleAs="h2"
              description="Check the number on your booking, or try a city."
            />
          )}
        </Box>
        <ChartPanel
          title="Flights that left on time"
          icon="clock"
          note="Within 15 minutes of their time, by the week they flew."
          figure={`${ON_TIME[ON_TIME.length - 1].share}%`}
          figureLabel="last week, with the storms"
        >
          <LineChart
            label="Share of flights that left on time, by week, in percent"
            data={ON_TIME}
            dataKey="week"
            series={[{ name: 'share', label: 'On time', color: 'primary' }]}
            height={240}
          />
        </ChartPanel>
        <Paragraph mt="5">
          Flying in the next 24 hours? We text you if anything changes, to the
          number on your booking.
        </Paragraph>
      </Container>
    </Section>
  );
}
