// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=37-55118
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/PinInput.tsx
// component=PinInput
// From specs/PinInput.tsx by code-connect.mjs: change that, not this.
// In Figma only: state=focused
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const state = instance.getEnum('state', {
  default: 'default',
  focused: 'focused',
  typing: 'typing',
  filled: 'filled',
  masked: 'masked',
  disabled: 'disabled',
});
const digit1 = instance.getString('digit 1');
const digit2 = instance.getString('digit 2');
const digit3 = instance.getString('digit 3');
const digit4 = instance.getString('digit 4');
const digit5 = instance.getString('digit 5');
const digit6 = instance.getString('digit 6');

export default {
  example: code(
    jsx('PinInput', {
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
      isMasked: state === 'masked',
      disabled: state === 'disabled',
      defaultValue: instance.getEnum('state', {
        default: undefined,
        focused: undefined,
        typing: [digit1, digit2, digit3].join(''),
        filled: [digit1, digit2, digit3, digit4, digit5, digit6].join(''),
        masked: [digit1, digit2, digit3, digit4, digit5, digit6].join(''),
        disabled: [digit1, digit2, digit3, digit4, digit5, digit6].join(''),
      }),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'PinInput')],
  id: 'Form/PinInput',
  metadata: { nestable: true },
};
