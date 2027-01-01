// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=21-53673
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Switch.tsx
// component=Switch
// From specs/Switch.tsx by code-connect.mjs: change that, not this.
// In Figma only: state=focused
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const state = instance.getEnum('state', {
  default: 'default',
  focused: 'focused',
  disabled: 'disabled',
});
const checked = instance.getBoolean('checked');
const children = instance.getString('children');
const hasLabel = instance.getBoolean('hasLabel');

export default {
  example: code(
    jsx(
      'Switch',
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
        defaultChecked: checked,
      },
      [hasLabel && children]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Switch')],
  id: 'Form/Switch/Solid',
  metadata: { nestable: true },
};
