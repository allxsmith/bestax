// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=21-37500
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Menu.tsx
// component=Menu.Section
// From specs/Menu.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, glyph, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const icon = glyph(instance, 'icon');
const hasIcon = instance.getBoolean('hasIcon');
const open = instance.getBoolean('open');

export default {
  example: code(
    jsx(
      'Menu.Section',
      { label, icon: hasIcon && jsx('Icon', icon), defaultOpen: open },
      [jsx('Menu.List', {}, [raw('children')])]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', hasIcon && 'Icon', 'Menu')],
  id: 'Components/Menu/SectionToggle',
  metadata: { nestable: true },
};
