// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=46-134245
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/CandlestickChart.tsx
// component=CandlestickChart
// From specs/CandlestickChart.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');
const volume = instance.getBoolean('volume');

export default {
  example: code(
    jsx('CandlestickChart', {
      label,
      showLabel,
      data: raw('data'),
      dataKey: raw('dataKey'),
      valueFormatter: raw('valueFormatter'),
      height: 260,
      type: instance.getEnum('type', { candle: undefined, ohlc: 'ohlc' }),
    })
  ),
  imports: [...from('@allxsmith/bestax-charts', 'CandlestickChart')],
  id: 'Charts/CandlestickChart',
  metadata: { nestable: true },
};
