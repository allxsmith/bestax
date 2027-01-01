// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=28-46372
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/layout/Level.tsx
// component=Level
// From specs/Level.tsx by code-connect.mjs: change that, not this.
// In Figma only: viewport
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;
const isMobile = instance.getBoolean('isMobile');

export default {
  example: code(jsx('Level', { isMobile }, [slot(instance, 'children')])),
  imports: [...from('@allxsmith/bestax-bulma', 'Level')],
  id: 'Layout/Level/Items',
  metadata: { nestable: true },
};
