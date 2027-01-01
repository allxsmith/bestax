// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=27-57608
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Skeleton.tsx
// component=Skeleton
// From specs/Skeleton.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(jsx('Skeleton')),
  imports: [...from('@allxsmith/bestax-bulma', 'Skeleton')],
  id: 'Elements/Skeleton/Block',
  metadata: { nestable: true },
};
