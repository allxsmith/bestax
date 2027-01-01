// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=52-239792
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/DateTimeInput.tsx
// component=DateTimeInput
// From specs/DateTimeInput.tsx by code-connect.mjs: change that, not this.
// In Figma only: timeOpen
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const presets = instance.getBoolean('presets');

export default {
  example: code(
    jsx('DateTimeInput', {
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
      defaultValue: raw('new Date(2026, 11, 18, 10, 30)'),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'DateTimeInput')],
  id: 'Form/DateTimeInput/Panel',
  metadata: { nestable: true },
};
