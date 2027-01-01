// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=28-73410
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Navbar.tsx
// component=Navbar.DropdownMenu
// From specs/Navbar.tsx by code-connect.mjs: change that, not this.
// In Figma only: color, isSpaced
import figma from 'figma';
import { code, from, jsx, parts } from './jsx';

const instance = figma.selectedInstance;
const up = instance.getBoolean('up');

export default {
  example: code(
    jsx('Navbar.DropdownMenu', { up }, [parts(instance, 'children')])
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Navbar')],
  id: 'Components/Navbar/DropdownMenu',
  metadata: { nestable: true },
};
