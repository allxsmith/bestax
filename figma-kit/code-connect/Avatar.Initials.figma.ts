// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=21-34856
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Avatar.tsx
// component=Avatar
// From specs/Avatar.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const initials = instance.getString('initials');

export default {
  example: code(
    jsx('Avatar', {
      initials,
      alt: 'Ana Ruiz',
      color: instance.getEnum('color', {
        default: undefined,
        primary: 'primary',
        link: 'link',
        info: 'info',
        success: 'success',
        warning: 'warning',
        danger: 'danger',
        black: 'black',
        dark: 'dark',
        light: 'light',
        white: 'white',
      }),
      shape: instance.getEnum('shape', {
        circle: undefined,
        rounded: 'rounded',
        square: 'square',
      }),
      size: instance.getEnum('size', {
        '48x48': '48x48',
        '16x16': '16x16',
        '24x24': '24x24',
        '32x32': '32x32',
        '64x64': '64x64',
        '96x96': '96x96',
        '128x128': '128x128',
      }),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Avatar')],
  id: 'Components/Avatar/Initials',
  metadata: { nestable: true },
};
