// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=42-75581
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Calendar.tsx
// component=Calendar
// From specs/Calendar.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const weekNumbers = instance.getBoolean('weekNumbers');
const disabled = instance.getBoolean('disabled');
const monthsToShow = instance.getEnum('monthsToShow', { '1': '1', '2': '2' });
const presets = instance.getBoolean('presets');

export default {
  example: code(
    jsx('Calendar', {
      selectionMode: 'range',
      defaultValue: raw('[new Date(2026, 11, 21), new Date(2026, 11, 24)]'),
      weekNumbers,
      disabled,
      monthsToShow: monthsToShow !== '1' && 2,
      presets: presets && raw('presets'),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Calendar')],
  id: 'Form/Calendar/Options',
  metadata: { nestable: true },
};
