// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=46-134486
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/CandlestickChart.tsx
// component=CandlestickChart
// From specs/CandlestickChart.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');
const feature = instance.getEnum('feature', {
  upColor: 'upColor',
  volumeHeight: 'volumeHeight',
  referenceLines: 'referenceLines',
});

export default {
  example: code(
    jsx('CandlestickChart', {
      label,
      showLabel,
      data: raw('data'),
      dataKey: raw('dataKey'),
      valueFormatter: raw('valueFormatter'),
      height: 260,
      referenceLines: feature === 'referenceLines' && raw('referenceLines'),
      volumeHeight: feature === 'volumeHeight' && '40%',
      upColor: feature === 'upColor' && 'info',
      downColor: feature === 'upColor' && 'warning',
    })
  ),
  imports: [...from('@allxsmith/bestax-charts', 'CandlestickChart')],
  id: 'Charts/CandlestickChart/Features',
  metadata: { nestable: true },
};
