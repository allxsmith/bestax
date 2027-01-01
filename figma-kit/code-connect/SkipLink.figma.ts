// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=27-53773
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/SkipLink.tsx
// component=SkipLink
// From specs/SkipLink.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const children = instance.getString('children');

export default {
  example: code(jsx('SkipLink', {}, [children])),
  imports: [...from('@allxsmith/bestax-bulma', 'SkipLink')],
  id: 'Elements/SkipLink',
  metadata: { nestable: true },
};
