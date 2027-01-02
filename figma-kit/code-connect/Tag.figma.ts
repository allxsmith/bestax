// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=9-759
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Tag.tsx
// component=Tag
// From specs/Tag.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const variant = instance.getEnum('variant', {
  solid: 'solid',
  light: 'light',
  soft: 'soft',
});
const isRounded = instance.getBoolean('isRounded');
const children = instance.getString('children');

export default {
  example: code(
    jsx(
      'Tag',
      {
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
          normal: undefined,
          medium: 'medium',
          large: 'large',
        }),
        isLight: variant === 'light',
        isSoft: variant === 'soft',
        isRounded,
      },
      [children]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Tag')],
  id: 'Elements/Tag',
  metadata: { nestable: true },
};
