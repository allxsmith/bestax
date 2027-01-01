// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=10-1976
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Checkbox.tsx
// component=Checkbox
// From specs/Checkbox.tsx by code-connect.mjs: change that, not this.
// In Figma only: state=focused
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const state = instance.getEnum('state', {
  default: 'default',
  focused: 'focused',
  disabled: 'disabled',
});
const checked = instance.getEnum('checked', {
  false: 'false',
  true: 'true',
  indeterminate: 'indeterminate',
});
const children = instance.getString('children');

export default {
  example: code(
    jsx(
      'Checkbox',
      {
        color: instance.getEnum('color', {
          default: undefined,
          primary: 'primary',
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
        disabled: state === 'disabled',
        defaultChecked: checked === 'true',
        indeterminate: checked === 'indeterminate',
      },
      [children]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Checkbox')],
  id: 'Form/Checkbox',
  metadata: { nestable: true },
};
