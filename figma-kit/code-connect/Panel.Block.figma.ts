// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=42-58284
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Panel.tsx
// component=Panel.Block
// From specs/Panel.tsx by code-connect.mjs: change that, not this.
// In Figma only: color, state=hovered, state=focused
import figma from 'figma';
import { code, from, glyph, jsx } from './jsx';

const instance = figma.selectedInstance;
const state = instance.getEnum('state', {
  default: 'default',
  hovered: 'hovered',
  focused: 'focused',
  active: 'active',
});
const icon = glyph(instance, 'icon');
const hasIcon = instance.getBoolean('hasIcon');
const children = instance.getString('children');

export default {
  example: code(
    jsx('Panel.Block', { href: '#', active: state === 'active' }, [
      hasIcon && jsx('Panel.Icon', icon),
      children,
    ])
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Panel')],
  id: 'Components/Panel/Block',
  metadata: { nestable: true },
};
