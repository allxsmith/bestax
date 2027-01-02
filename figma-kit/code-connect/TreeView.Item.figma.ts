// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=28-67028
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/TreeView.tsx
// component=TreeView.Item
// From specs/TreeView.tsx by code-connect.mjs: change that, not this.
// In Figma only: checked, size, state=hovered, state=focused, state=active, state=selected
import figma from 'figma';
import { code, from, glyph, jsx, raw, short } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const icon = glyph(instance, 'icon');
const hasIcon = instance.getBoolean('hasIcon');
const state = instance.getEnum('state', {
  default: 'default',
  hovered: 'hovered',
  focused: 'focused',
  active: 'active',
  selected: 'selected',
  disabled: 'disabled',
});
const expanded = instance.getEnum('expanded', {
  none: 'none',
  false: 'false',
  true: 'true',
});

export default {
  example: code(
    jsx(
      'TreeView.Item',
      {
        value: raw('value'),
        label,
        icon: hasIcon && short(icon),
        disabled: state === 'disabled',
      },
      [expanded !== 'none' && raw('children')]
    )
  ),
  imports: [
    ...from(
      '@allxsmith/bestax-bulma',
      hasIcon && icon.variant && 'Icon',
      'TreeView'
    ),
  ],
  id: 'Components/TreeView/Item',
  metadata: { nestable: true },
};
