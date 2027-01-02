// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-106218
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Pre.tsx
// component=Pre
// From specs/Pre.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const children = instance.getString('children');

export default {
  example: code(jsx('Pre', {}, [jsx('Code', {}, [children])])),
  imports: [...from('@allxsmith/bestax-bulma', 'Code', 'Pre')],
  id: 'Elements/Pre',
  metadata: { nestable: true },
};
