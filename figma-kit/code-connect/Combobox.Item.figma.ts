// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=53-40285
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Combobox.tsx
// component=Combobox.Item
// From specs/Combobox.tsx by code-connect.mjs: change that, not this.
// In Figma only: checked=false indented, size, state=hovered, state=highlighted
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const checked = instance.getEnum('checked', {
  false: 'false',
  true: 'true',
  'false indented': 'false indented',
});
const state = instance.getEnum('state', {
  default: 'default',
  hovered: 'hovered',
  highlighted: 'highlighted',
  disabled: 'disabled',
});
const children = instance.getString('children');

export default {
  example: code(
    jsx(
      'Combobox.Item',
      {
        value: raw('value'),
        checked: checked === 'true',
        disabled: state === 'disabled',
      },
      [children]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Combobox')],
  id: 'Form/Combobox/Item',
  metadata: { nestable: true },
};
