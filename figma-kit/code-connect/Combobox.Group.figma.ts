// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=53-40350
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Combobox.tsx
// component=Combobox.Group
// From specs/Combobox.tsx by code-connect.mjs: change that, not this.
// In Figma only: divided, size
import figma from 'figma';
import { code, from, jsx, parts } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');

export default {
  example: code(
    jsx('Combobox.Group', { label }, [parts(instance, 'children')])
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Combobox')],
  id: 'Form/Combobox/Group',
  metadata: { nestable: true },
};
