// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=21-1574
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Progress.tsx
// component=Progress
// From specs/Progress.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx('Progress', {
      color: instance.getEnum('color', {
        default: undefined,
        primary: 'primary',
        link: 'link',
        info: 'info',
        success: 'success',
        warning: 'warning',
        danger: 'danger',
        white: 'white',
        light: 'light',
        dark: 'dark',
        black: 'black',
      }),
      size: instance.getEnum('size', {
        default: undefined,
        small: 'small',
        medium: 'medium',
        large: 'large',
      }),
      max: 100,
      value: instance.getEnum('value', {
        '50': 50,
        '0': 0,
        '25': 25,
        '75': 75,
        '100': 100,
        indeterminate: undefined,
      }),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Progress')],
  id: 'Elements/Progress',
  metadata: { nestable: true },
};
