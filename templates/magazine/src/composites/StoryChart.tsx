import { Figure } from '@allxsmith/bestax-bulma';
import { BarChart, LineChart } from '@allxsmith/bestax-charts';
import { SHIPS_SEEN, STARS_COUNTED, type ChartName } from '../content';

/**
 * A chart inside a story, with its caption: the figures the story is
 * about, drawn by bestax-charts in Bulma's colors, so it follows the color
 * scheme. Each chart keeps its data table for a screen reader.
 */
export function StoryChart({ name }: { name: ChartName }) {
  return (
    <Figure my="6" fontFamily="primary">
      {name === 'ships' ? (
        <BarChart
          label="Ships seen from Gullhaven Point on an average day, by decade"
          data={SHIPS_SEEN}
          dataKey="decade"
          series={[{ name: 'ships', label: 'Ships a day', color: 'primary' }]}
          height={260}
        />
      ) : (
        <LineChart
          label="Stars counted in one patch of sky over Tarn Hill, each autumn"
          data={STARS_COUNTED}
          dataKey="year"
          series={[{ name: 'stars', label: 'Stars counted', color: 'primary' }]}
          height={260}
        />
      )}
      <Figure.Caption textSize="7" textColor="grey" textAlign="centered" mt="2">
        {name === 'ships'
          ? 'Ships seen on an average day, by decade, from the keepers’ own counts.'
          : 'Stars counted in the same coin-sized patch of sky, each autumn since 2017.'}
      </Figure.Caption>
    </Figure>
  );
}
