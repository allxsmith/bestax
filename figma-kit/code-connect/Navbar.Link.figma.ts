// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=28-72836
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Navbar.tsx
// component=Navbar.Link
// From specs/Navbar.tsx by code-connect.mjs: change that, not this.
// In Figma only: color, isSpaced, state
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const arrowless = instance.getBoolean('arrowless');
const children = instance.getString('children');

export default {
  example: code(jsx('Navbar.Link', { arrowless }, [children])),
  imports: [...from('@allxsmith/bestax-bulma', 'Navbar')],
  id: 'Components/Navbar/Link',
  metadata: { nestable: true },
};
