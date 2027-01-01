// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=59-101493
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/DateTimeRangeInput.tsx
// component=DateTimeRangeInput
// From specs/DateTimeRangeInput.tsx by code-connect.mjs: change that, not this.
// In Figma only: timeOpen
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx('DateTimeRangeInput', {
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
      defaultValue: raw('defaultValue'),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'DateTimeRangeInput')],
  id: 'Form/DateTimeRangeInput/Panel',
  metadata: { nestable: true },
};
