// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=21-37456
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Menu.tsx
// component=Menu.Label
// From specs/Menu.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const children = instance.getString('children');

export default {
  example: code(jsx('Menu.Label', {}, [children])),
  imports: [...from('@allxsmith/bestax-bulma', 'Menu')],
  id: 'Components/Menu/Label',
  metadata: { nestable: true },
};
