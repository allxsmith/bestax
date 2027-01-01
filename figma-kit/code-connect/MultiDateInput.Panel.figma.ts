// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=49-131291
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/MultiDateInput.tsx
// component=MultiDateInput
// From specs/MultiDateInput.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const presets = instance.getBoolean('presets');

export default {
  example: code(
    jsx('MultiDateInput', {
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
      defaultValue: raw('defaultValue'),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'MultiDateInput')],
  id: 'Form/MultiDateInput/Panel',
  metadata: { nestable: true },
};
