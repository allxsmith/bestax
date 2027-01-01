// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=36-118189
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Content.tsx
// component=Content
// From specs/Content.tsx by code-connect.mjs: change that, not this.
// In Figma only: size
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const children = instance.getString('children');

export default {
  example: code(jsx('blockquote', {}, [children])),
  imports: [],
  id: 'Elements/Content/Quote',
  metadata: { nestable: true },
};
