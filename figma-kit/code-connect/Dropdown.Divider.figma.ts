// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=23-6980
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Dropdown.tsx
// component=Dropdown.Divider
// From specs/Dropdown.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(jsx('Dropdown.Divider')),
  imports: [...from('@allxsmith/bestax-bulma', 'Dropdown')],
  id: 'Components/Dropdown/Divider',
  metadata: { nestable: true },
};
