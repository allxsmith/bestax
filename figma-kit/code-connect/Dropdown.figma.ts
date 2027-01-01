// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=23-7402
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Dropdown.tsx
// component=Dropdown
// From specs/Dropdown.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, glyph, jsx, raw, short } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const icon = glyph(instance, 'icon');
const trigger = instance.getEnum('trigger', { label: 'label', icon: 'icon' });
const up = instance.getBoolean('up');
const right = instance.getBoolean('right');
const active = instance.getBoolean('active');

export default {
  example: code(
    jsx(
      'Dropdown',
      { label, icon: trigger !== 'label' && short(icon), up, right, active },
      [raw('items')]
    )
  ),
  imports: [
    ...from(
      '@allxsmith/bestax-bulma',
      'Dropdown',
      trigger !== 'label' && icon.variant && 'Icon'
    ),
  ],
  id: 'Components/Dropdown',
  metadata: { nestable: true },
};
