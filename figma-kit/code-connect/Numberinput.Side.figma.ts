// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=37-9982
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Numberinput.tsx
// component=Numberinput
// From specs/Numberinput.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, number } from './jsx';

const instance = figma.selectedInstance;
const value = instance.getString('value');
const compact = instance.getBoolean('compact');
const controlsRounded = instance.getBoolean('controlsRounded');

export default {
  example: code(
    jsx('Numberinput', {
      defaultValue: number(value),
      color: instance.getEnum('color', {
        default: undefined,
        primary: 'primary',
        link: 'link',
        info: 'info',
        success: 'success',
        warning: 'warning',
        danger: 'danger',
        light: 'light',
        dark: 'dark',
      }),
      compact,
      controlsRounded,
      controlsPosition: instance.getEnum('controlsPosition', {
        right: 'right',
        left: 'left',
      }),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Numberinput')],
  id: 'Form/Numberinput/Side',
  metadata: { nestable: true },
};
