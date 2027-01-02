// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=41-128927
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/layout/Footer.tsx
// component=Footer
// From specs/Footer.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(jsx('Footer', {}, [slot(instance, 'children')])),
  imports: [...from('@allxsmith/bestax-bulma', 'Footer')],
  id: 'Layout/Footer',
  metadata: { nestable: true },
};
