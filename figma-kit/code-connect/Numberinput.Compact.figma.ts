// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=36-86364
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Numberinput.tsx
// component=Numberinput
// From specs/Numberinput.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, number } from './jsx';

const instance = figma.selectedInstance;
const value = instance.getString('value');
const controlsRounded = instance.getBoolean('controlsRounded');

export default {
  example: code(
    jsx('Numberinput', {
      compact: true,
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
      size: instance.getEnum('size', {
        normal: undefined,
        small: 'small',
        medium: 'medium',
        large: 'large',
      }),
      controlsRounded,
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Numberinput')],
  id: 'Form/Numberinput/Compact',
  metadata: { nestable: true },
};
