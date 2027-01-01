// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=41-47973
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Calendar.tsx
// component=Calendar
// From specs/Calendar.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;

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
      size: instance.getEnum('size', {
        normal: undefined,
        small: 'small',
        medium: 'medium',
        large: 'large',
      }),
      selectionMode: instance.getEnum('selectionMode', {
        single: undefined,
        multiple: 'multiple',
        range: 'range',
      }),
      defaultValue: instance.getEnum('selectionMode', {
        single: raw('new Date(2026, 11, 18)'),
        multiple: raw('defaultValue'),
        range: raw('[new Date(2026, 11, 21), new Date(2026, 11, 24)]'),
      }),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Calendar')],
  id: 'Form/Calendar',
  metadata: { nestable: true },
};
