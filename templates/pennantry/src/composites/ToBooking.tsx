import { BarChart } from '@allxsmith/bestax-charts';
import { Paragraph, Title } from '@allxsmith/bestax-bulma';
import type { Total } from '../data/figures';
import { count } from '../data/write';
import { MADE } from './money';

/** How many visits went on to look at dates, and to book. */
export function ToBooking({ total, when }: { total: Total; when: string }) {
  return (
    <div>
      <Title as="h3" textSize="5" mb="0">
        From a visit to a booking
      </Title>
      <Paragraph className="is-quiet" textSize="7" mb="2">
        {((total.booked / total.visits) * 100).toFixed(1)}% of visits ended in
        one. Everything that ran {when}.
      </Paragraph>
      <BarChart
        label="From a visit to a booking"
        orientation="vertical"
        grid="none"
        data={[
          { step: 'Visited', people: total.visits },
          { step: 'Looked at dates', people: total.looked },
          { step: 'Booked', people: total.booked },
        ]}
        dataKey="step"
        series={[{ name: 'people', label: 'Visits', color: MADE }]}
        valueFormatter={count}
        showLabels
        height={170}
        hasXAxis={false}
        yAxisProps={{ width: 120, axisLine: false }}
        barProps={{ barSize: 22, radius: 3, minPointSize: 2 }}
        chartProps={{ margin: { top: 4, right: 56, bottom: 0, left: 0 } }}
      />
    </div>
  );
}
