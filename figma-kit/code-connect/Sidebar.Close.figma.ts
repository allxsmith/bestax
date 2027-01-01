// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-14474
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Sidebar.tsx
// component=Sidebar.Close
// From specs/Sidebar.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(jsx('Sidebar.Close')),
  imports: [...from('@allxsmith/bestax-bulma', 'Sidebar')],
  id: 'Components/Sidebar/Close',
  metadata: { nestable: true },
};
