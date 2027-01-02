// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=21-144
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/IconText.tsx
// component=IconText
// From specs/IconText.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, glyph, jsx } from './jsx';

const instance = figma.selectedInstance;
const icon = glyph(instance, 'icon');
const children = instance.getString('children');

export default {
  example: code(
    jsx(
      'IconText',
      {
        textColor: instance.getEnum('color', {
          default: undefined,
          primary: 'primary',
          link: 'link',
          info: 'info',
          success: 'success',
          warning: 'warning',
          danger: 'danger',
        }),
        iconProps: {
          name: icon.name,
          size: instance.getEnum('iconSize', {
            normal: undefined,
            small: 'small',
            medium: 'medium',
            large: 'large',
          }),
        },
      },
      [children]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'IconText')],
  id: 'Elements/IconText',
  metadata: { nestable: true },
};
