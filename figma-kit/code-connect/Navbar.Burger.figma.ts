// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=28-73435
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Navbar.tsx
// component=Navbar.Burger
// From specs/Navbar.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const active = instance.getBoolean('active');

export default {
  example: code(jsx('Navbar.Burger', { active })),
  imports: [...from('@allxsmith/bestax-bulma', 'Navbar')],
  id: 'Components/Navbar/Burger',
  metadata: { nestable: true },
};
