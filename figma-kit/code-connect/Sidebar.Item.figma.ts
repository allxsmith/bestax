// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-14465
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Menu.tsx
// component=Menu.Item
// From specs/Sidebar.tsx by code-connect.mjs: change that, not this.
// In Figma only: state=hovered, state=focused, state=pressed
import figma from 'figma';
import { code, from, glyph, jsx, short } from './jsx';

const instance = figma.selectedInstance;
const icon = glyph(instance, 'icon');
const hasIcon = instance.getBoolean('hasIcon');
const state = instance.getEnum('state', {
  default: 'default',
  hovered: 'hovered',
  focused: 'focused',
  pressed: 'pressed',
  active: 'active',
});
const children = instance.getString('children');

export default {
  example: code(
    jsx(
      'Menu.Item',
      { href: '#', icon: hasIcon && short(icon), active: state === 'active' },
      [children]
    )
  ),
  imports: [
    ...from(
      '@allxsmith/bestax-bulma',
      'Menu',
      hasIcon && icon.variant && 'Icon'
    ),
  ],
  id: 'Components/Sidebar/Item',
  metadata: { nestable: true },
};
