// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=21-56309
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Tabs.tsx
// component=Tabs.Tab
// From specs/Tabs.tsx by code-connect.mjs: change that, not this.
// In Figma only: style, size, state=hovered, state=focused, state=active
import figma from 'figma';
import { code, from, glyph, jsx } from './jsx';

const instance = figma.selectedInstance;
const icon = glyph(instance, 'icon');
const hasIcon = instance.getBoolean('hasIcon');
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
      'Tabs.Tab',
      { index: 0, icon: hasIcon && icon.name, disabled: state === 'disabled' },
      [children]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Tabs')],
  id: 'Components/Tabs/Tab',
  metadata: { nestable: true },
};
