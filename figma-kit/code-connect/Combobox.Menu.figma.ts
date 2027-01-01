// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=53-40421
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Combobox.tsx
// component=Combobox.Menu
// From specs/Combobox.tsx by code-connect.mjs: change that, not this.
// In Figma only: size
import figma from 'figma';
import { code, from, jsx, parts } from './jsx';

const instance = figma.selectedInstance;
const empty = instance.getBoolean('empty');

export default {
  example: code(
    jsx('Combobox.Menu', {}, [
      empty
        ? jsx('Combobox.Empty', {}, ['No countries match'])
        : jsx('Combobox.List', {}, [parts(instance, 'children')]),
    ])
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Combobox')],
  id: 'Form/Combobox/Menu',
  metadata: { nestable: true },
};
