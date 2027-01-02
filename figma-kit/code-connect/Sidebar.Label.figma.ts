// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-14466
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Menu.tsx
// component=Menu.Label
// From specs/Sidebar.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const children = instance.getString('children');

export default {
  example: code(jsx('Menu.Label', {}, [children])),
  imports: [...from('@allxsmith/bestax-bulma', 'Menu')],
  id: 'Components/Sidebar/Label',
  metadata: { nestable: true },
};
