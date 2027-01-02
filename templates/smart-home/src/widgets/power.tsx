import { AreaChart } from '@allxsmith/bestax-charts';
import { defineWidget, WidgetCorner } from '../blocks/widget-board';
import { Reading } from '../composites/Reading';
import { allOf, HOURS, loudest, runningNow, wattsOf } from '../data/energy';
import { useHome } from '../home';

const DATA = HOURS.map(hour => ({ hour: hour.label, kwh: allOf([hour]) }));

export const power = defineWidget({
  id: 'power',
  name: 'Power now',
  about: 'What the house draws, and today so far.',
  icon: 'bolt',
  sizes: ['wide', 'small'],
  component: function Power({ size }) {
    const { home } = useHome();
    const rows = runningNow(home);
    const figure = (
      <div>
        <Reading unit="kW">{(wattsOf(rows) / 1000).toFixed(1)}</Reading>
        <p className="quiet">
          {loudest(rows).replace(/^The (\w)/, (_, a) => a.toUpperCase())} of it
        </p>
      </div>
    );
    if (size === 'small') return figure;
    return (
      <>
        <WidgetCorner>
          <span className="quiet">Since midnight</span>
        </WidgetCorner>
        <div className="power-tile">
          {figure}
          <AreaChart
            label="Power in each hour since midnight"
            data={DATA}
            dataKey="hour"
            series={[{ name: 'kwh', label: 'Used', color: 'var(--chart-1)' }]}
            valueFormatter={value => value.toFixed(1)}
            unit=" kWh"
            height={88}
            grid="none"
            hasXAxis={false}
            hasYAxis={false}
            fillOpacity={0.16}
            strokeWidth={2}
            chartProps={{ margin: { top: 6, right: 0, bottom: 0, left: 0 } }}
          />
        </div>
      </>
    );
  },
});
