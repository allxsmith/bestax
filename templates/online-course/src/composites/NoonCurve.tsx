import { LineChart } from '@allxsmith/bestax-charts';
import type { Climb } from '../practice';
import { clock, inWords } from '../sun';

/** The sun's height around noon: up, still for a moment, and down. */
export function NoonCurve({ climb }: { climb: Climb }) {
  const data = [-20, -16, -12, -8, -4, 0, 4, 8, 12, 16, 20].map(from => ({
    time: clock(climb.at + from),
    height: climb.height - climb.bend * from * from,
  }));
  // Three or four lines, a round number of minutes of arc apart.
  const fall = climb.bend * 400;
  const apart = [1, 2, 5, 10, 20, 50].find(step => fall / step <= 4) ?? 100;
  const top = Math.ceil(climb.height / apart) * apart;
  const lines = Array.from(
    { length: Math.ceil((top - climb.height + fall) / apart) + 1 },
    (_, i) => top - i * apart
  ).reverse();
  return (
    <LineChart
      label={`The sun’s height climbs, holds still at ${clock(climb.at)} and falls again`}
      data={data}
      dataKey="time"
      series={[{ name: 'height', label: 'Height', color: 'primary' }]}
      hasDots
      height={210}
      yAxisProps={{
        domain: [lines[0], top],
        ticks: lines,
        width: 76,
      }}
      valueFormatter={value => inWords(value)}
      referenceLines={[
        {
          x: clock(climb.at),
          label: 'Noon',
          labelPosition: 'insideBottomLeft',
        },
      ]}
    />
  );
}
