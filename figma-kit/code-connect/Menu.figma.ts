// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=21-37501
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Menu.tsx
// component=Menu
// From specs/Menu.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, parts } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(jsx('Menu', {}, [parts(instance, 'children')])),
  imports: [...from('@allxsmith/bestax-bulma', 'Menu')],
  id: 'Components/Menu',
  metadata: { nestable: true },
};
