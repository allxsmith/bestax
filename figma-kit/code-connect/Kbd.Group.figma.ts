// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=27-53372
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Kbd.tsx
// component=Kbd.Group
// From specs/Kbd.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, parts } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(jsx('Kbd.Group', {}, [parts(instance, 'children')])),
  imports: [...from('@allxsmith/bestax-bulma', 'Kbd')],
  id: 'Elements/Kbd/Group',
  metadata: { nestable: true },
};
