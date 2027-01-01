// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=28-73713
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Navbar.tsx
// component=Navbar.Item
// From specs/Navbar.tsx by code-connect.mjs: change that, not this.
// In Figma only: color, state=hovered, state=focused, state=pressed
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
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
    jsx('Navbar.Item', { href: '#', active: state === 'active' }, [children])
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Navbar')],
  id: 'Components/Navbar/Mobile/DropdownItem',
  metadata: { nestable: true },
};
