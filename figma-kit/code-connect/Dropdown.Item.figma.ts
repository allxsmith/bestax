// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=23-6979
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Dropdown.tsx
// component=Dropdown.Item
// From specs/Dropdown.tsx by code-connect.mjs: change that, not this.
// In Figma only: state=hovered, state=focused
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const state = instance.getEnum('state', {
  default: 'default',
  hovered: 'hovered',
  focused: 'focused',
  active: 'active',
  disabled: 'disabled',
});
const children = instance.getString('children');

export default {
  example: code(
    jsx(
      'Dropdown.Item',
      { active: state === 'active', disabled: state === 'disabled' },
      [children]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Dropdown')],
  id: 'Components/Dropdown/Item',
  metadata: { nestable: true },
};
