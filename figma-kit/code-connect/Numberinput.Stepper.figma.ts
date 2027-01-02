// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=37-10319
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Numberinput.tsx
// component=Numberinput
// From specs/Numberinput.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, number } from './jsx';

const instance = figma.selectedInstance;
const value = instance.getString('value');

export default {
  example: code(
    jsx('Numberinput', {
      variant: 'stepper',
      defaultValue: number(value),
      inputColor: instance.getEnum('inputColor', {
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
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Numberinput')],
  id: 'Form/Numberinput/Stepper',
  metadata: { nestable: true },
};
