// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=46-82920
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Pagination.tsx
// component=Pagination.Ellipsis
// From specs/Pagination.tsx by code-connect.mjs: change that, not this.
// In Figma only: size
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(jsx('Pagination.Ellipsis')),
  imports: [...from('@allxsmith/bestax-bulma', 'Pagination')],
  id: 'Components/Pagination/Ellipsis',
  metadata: { nestable: true },
};
