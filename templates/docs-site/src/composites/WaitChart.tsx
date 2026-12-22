import { Figure } from '@allxsmith/bestax-bulma';
import { LineChart } from '@allxsmith/bestax-charts';
import { WAITS } from '../content';

/** How long each strategy waits before each retry. */
export function WaitChart() {
  return (
    <Figure my="5">
      <LineChart
        label="Seconds waited before each retry, by strategy"
        data={WAITS}
        dataKey="retry"
        series={[
          { name: 'exponential', label: 'Exponential', color: 'primary' },
          { name: 'linear', label: 'Linear', color: 'success' },
          { name: 'fixed', label: 'Fixed', color: 'warning' },
        ]}
        withLegend
        height={260}
      />
      <Figure.Caption textSize="7" textColor="grey" mt="2">
        Seconds before each retry, from a base of two seconds and with no
        jitter.
      </Figure.Caption>
    </Figure>
  );
}
