// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-120713
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Badge.tsx
// component=Badge
// From specs/Badge.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, number, slot } from './jsx';

const instance = figma.selectedInstance;
const dot = instance.getBoolean('dot');
const content = instance.getString('content');

export default {
  example: code(
    jsx(
      'Badge',
      {
        color: instance.getEnum('color', {
          danger: undefined,
          primary: 'primary',
          link: 'link',
          info: 'info',
          success: 'success',
          warning: 'warning',
          black: 'black',
          dark: 'dark',
          light: 'light',
          white: 'white',
        }),
        overlap: instance.getEnum('overlap', {
          square: undefined,
          circle: 'circle',
        }),
        position: instance.getEnum('position', {
          'top-right': undefined,
          'top-left': 'top-left',
          'bottom-right': 'bottom-right',
          'bottom-left': 'bottom-left',
        }),
        dot,
        content: !dot && number(content),
      },
      [slot(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Badge')],
  id: 'Components/Badge/Overlay',
  metadata: { nestable: true },
};
