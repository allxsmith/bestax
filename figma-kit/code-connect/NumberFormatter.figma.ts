// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=27-55874
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/NumberFormatter.tsx
// component=NumberFormatter
// From specs/NumberFormatter.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, number, raw } from './jsx';

const instance = figma.selectedInstance;
const valueDecimal = instance.getString('value decimal');
const valueCurrency = instance.getString('value currency');
const valuePercent = instance.getString('value percent');
const valueUnit = instance.getString('value unit');
const valueCompact = instance.getString('value compact');
const valueSigned = instance.getString('value signed');

export default {
  example: code(
    jsx('NumberFormatter', {
      value: instance.getEnum('format', {
        decimal: number(valueDecimal),
        currency: number(valueCurrency),
        percent: number(valuePercent),
        unit: number(valueUnit),
        compact: number(valueCompact),
        signed: number(valueSigned),
      }),
      format: instance.getEnum('format', {
        decimal: undefined,
        currency: raw("{ style: 'currency', currency: 'USD' }"),
        percent: raw("{ style: 'percent', maximumFractionDigits: 1 }"),
        unit: raw("{ style: 'unit', unit: 'kilometer-per-hour' }"),
        compact: raw("{ notation: 'compact' }"),
        signed: raw("{ style: 'percent', signDisplay: 'exceptZero' }"),
      }),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'NumberFormatter')],
  id: 'Elements/NumberFormatter',
  metadata: { nestable: true },
};
