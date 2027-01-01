// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=21-35110
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Avatar.tsx
// component=Avatar
// From specs/Avatar.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, glyph, jsx } from './jsx';

const instance = figma.selectedInstance;
const icon = glyph(instance, 'icon');
const state = instance.getEnum('state', {
  default: 'default',
  focused: 'focused',
});

export default {
  example: code(
    jsx('Avatar', {
      icon: jsx('Icon', icon),
      alt: 'Guest',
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
      href: state !== 'default' && '#',
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Avatar', 'Icon')],
  id: 'Components/Avatar/Icon',
  metadata: { nestable: true },
};
