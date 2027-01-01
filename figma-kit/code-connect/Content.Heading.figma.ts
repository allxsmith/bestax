// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=36-118166
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Content.tsx
// component=Content
// From specs/Content.tsx by code-connect.mjs: change that, not this.
// In Figma only: size
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const children = instance.getString('children');

export default {
  example: code(
    instance.getEnum('level', {
      h1: jsx('h1', {}, [children]),
      h2: jsx('h2', {}, [children]),
      h3: jsx('h3', {}, [children]),
      h4: jsx('h4', {}, [children]),
      h5: jsx('h5', {}, [children]),
      h6: jsx('h6', {}, [children]),
    })
  ),
  imports: [],
  id: 'Elements/Content/Heading',
  metadata: { nestable: true },
};
