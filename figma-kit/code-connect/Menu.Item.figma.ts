// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=21-37455
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Menu.tsx
// component=Menu.Item
// From specs/Menu.tsx by code-connect.mjs: change that, not this.
// In Figma only: state=hovered, state=focused, state=pressed
import figma from 'figma';
import { code, from, glyph, jsx } from './jsx';

const instance = figma.selectedInstance;
const icon = glyph(instance, 'icon');
const hasIcon = instance.getBoolean('hasIcon');
const state = instance.getEnum('state', {
  default: 'default',
  hovered: 'hovered',
  focused: 'focused',
  active: 'active',
  pressed: 'pressed',
});
const children = instance.getString('children');

export default {
  example: code(
    jsx(
      'Menu.Item',
      {
        href: '#',
        icon: hasIcon && jsx('Icon', icon),
        active: state === 'active',
      },
      [children]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', hasIcon && 'Icon', 'Menu')],
  id: 'Components/Menu/Item',
  metadata: { nestable: true },
};
