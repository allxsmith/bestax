// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=9-88
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Icon.tsx
// component=Icon
// From specs/Icon.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, glyph, jsx } from './jsx';

const instance = figma.selectedInstance;
const name = glyph(instance, 'name');

export default {
  example: code(
    jsx('Icon', {
      ...name,
      size: instance.getEnum('size', {
        normal: undefined,
        small: 'small',
        medium: 'medium',
        large: 'large',
      }),
      textColor: instance.getEnum('color', {
        default: undefined,
        primary: 'primary',
        link: 'link',
        info: 'info',
        success: 'success',
        warning: 'warning',
        danger: 'danger',
      }),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Icon')],
  id: 'Elements/Icon',
  metadata: { nestable: true },
};
