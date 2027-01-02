// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=57-137583
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/DateRangeInput.tsx
// component=DateRangeInput
// From specs/DateRangeInput.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const presets = instance.getBoolean('presets');

export default {
  example: code(
    jsx('DateRangeInput', {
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
      presets: presets && raw('presets'),
      defaultValue: raw('[new Date(2026, 11, 21), new Date(2026, 11, 24)]'),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'DateRangeInput')],
  id: 'Form/DateRangeInput/Panel',
  metadata: { nestable: true },
};
