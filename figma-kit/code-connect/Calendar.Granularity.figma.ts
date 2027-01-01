// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=41-51838
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Calendar.tsx
// component=Calendar
// From specs/Calendar.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const selectionMode = instance.getEnum('selectionMode', {
  single: 'single',
  range: 'range',
});

export default {
  example: code(
    jsx('Calendar', {
      color: instance.getEnum('color', {
        primary: undefined,
        link: 'link',
        info: 'info',
        success: 'success',
        warning: 'warning',
        danger: 'danger',
      }),
      granularity: instance.getEnum('granularity', {
        week: 'week',
        month: 'month',
        quarter: 'quarter',
        year: 'year',
      }),
      selectionMode: instance.getEnum('selectionMode', {
        single: undefined,
        range: 'range',
      }),
      defaultValue:
        selectionMode === 'single'
          ? instance.getEnum('granularity', {
              week: raw('new Date(2026, 11, 18)'),
              month: raw('new Date(2026, 7, 1)'),
              quarter: raw('new Date(2026, 3, 1)'),
              year: raw('new Date(2027, 0, 1)'),
            })
          : instance.getEnum('granularity', {
              week: raw('[new Date(2026, 11, 6), new Date(2026, 11, 20)]'),
              month: raw('[new Date(2026, 3, 1), new Date(2026, 7, 1)]'),
              quarter: raw('[new Date(2026, 0, 1), new Date(2026, 6, 1)]'),
              year: raw('[new Date(2027, 0, 1), new Date(2029, 0, 1)]'),
            }),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Calendar')],
  id: 'Form/Calendar/Granularity',
  metadata: { nestable: true },
};
