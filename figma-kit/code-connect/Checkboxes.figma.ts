// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=27-61757
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Checkboxes.tsx
// component=Checkboxes
// From specs/Checkboxes.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, parts } from './jsx';

const instance = figma.selectedInstance;
const disabled = instance.getBoolean('disabled');

export default {
  example: code(jsx('Checkboxes', { disabled }, [parts(instance, 'children')])),
  imports: [...from('@allxsmith/bestax-bulma', 'Checkboxes')],
  id: 'Form/Checkboxes',
  metadata: { nestable: true },
};
