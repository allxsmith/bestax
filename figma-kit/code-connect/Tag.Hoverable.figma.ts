// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=21-59981
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Tag.tsx
// component=Tag
// From specs/Tag.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const variant = instance.getEnum('variant', { solid: 'solid', light: 'light' });
const children = instance.getString('children');

export default {
  example: code(
    jsx(
      'Tag',
      {
        as: 'button',
        isHoverable: true,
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
        isLight: variant !== 'solid',
      },
      [children]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Tag')],
  id: 'Elements/Tag/Hoverable',
  metadata: { nestable: true },
};
