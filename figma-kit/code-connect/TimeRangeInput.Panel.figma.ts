// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=53-82147
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/TimeRangeInput.tsx
// component=TimeRangeInput
// From specs/TimeRangeInput.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const enableSeconds = instance.getBoolean('enableSeconds');

export default {
  example: code(
    jsx('TimeRangeInput', {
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
      defaultValue: raw('defaultValue'),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'TimeRangeInput')],
  id: 'Form/TimeRangeInput/Panel',
  metadata: { nestable: true },
};
