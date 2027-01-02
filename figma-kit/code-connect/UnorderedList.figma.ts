// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=36-119539
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/UnorderedList.tsx
// component=UnorderedList
// From specs/UnorderedList.tsx by code-connect.mjs: change that, not this.
// In Figma only: marker
import figma from 'figma';
import { code, from, jsx, parts } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(jsx('UnorderedList', {}, [parts(instance, 'children')])),
  imports: [...from('@allxsmith/bestax-bulma', 'UnorderedList')],
  id: 'Elements/UnorderedList',
  metadata: { nestable: true },
};
