// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-122956
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Popover.tsx
// component=Popover.Footer
// From specs/Popover.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, parts } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(jsx('Popover.Footer', {}, [parts(instance, 'children')])),
  imports: [...from('@allxsmith/bestax-bulma', 'Popover')],
  id: 'Components/Popover/Footer',
  metadata: { nestable: true },
};
