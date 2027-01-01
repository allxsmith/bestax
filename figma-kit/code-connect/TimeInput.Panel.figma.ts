// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-105909
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/TimeInput.tsx
// component=TimeInput
// From specs/TimeInput.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const enableSeconds = instance.getBoolean('enableSeconds');

export default {
  example: code(
    jsx('TimeInput', {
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
      hourFormat: instance.getEnum('hourFormat', {
        '24': undefined,
        '12': '12',
      }),
      enableSeconds,
      defaultValue: raw('new Date(2026, 11, 15, 9, 30)'),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'TimeInput')],
  id: 'Form/TimeInput/Panel',
  metadata: { nestable: true },
};
