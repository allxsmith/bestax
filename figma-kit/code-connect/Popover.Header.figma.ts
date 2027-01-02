// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-122951
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Popover.tsx
// component=Popover.Header
// From specs/Popover.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const children = instance.getString('children');

export default {
  example: code(jsx('Popover.Header', {}, [children])),
  imports: [...from('@allxsmith/bestax-bulma', 'Popover')],
  id: 'Components/Popover/Header',
  metadata: { nestable: true },
};
