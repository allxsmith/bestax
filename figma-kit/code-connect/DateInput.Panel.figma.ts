// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=46-75945
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/DateInput.tsx
// component=DateInput
// From specs/DateInput.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const presets = instance.getBoolean('presets');

export default {
  example: code(
    jsx('DateInput', {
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
      defaultValue: raw('new Date(2026, 11, 18)'),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'DateInput')],
  id: 'Form/DateInput/Panel',
  metadata: { nestable: true },
};
