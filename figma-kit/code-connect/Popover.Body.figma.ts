// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-122953
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Popover.tsx
// component=Popover.Body
// From specs/Popover.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(jsx('Popover.Body', {}, [slot(instance, 'children')])),
  imports: [...from('@allxsmith/bestax-bulma', 'Popover')],
  id: 'Components/Popover/Body',
  metadata: { nestable: true },
};
