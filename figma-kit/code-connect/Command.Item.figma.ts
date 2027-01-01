// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=37-92508
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Command.tsx
// component=Command.Item
// From specs/Command.tsx by code-connect.mjs: change that, not this.
// In Figma only: state=hovered, state=active
import figma from 'figma';
import { code, from, glyph, jsx, raw, slot } from './jsx';

const instance = figma.selectedInstance;
const state = instance.getEnum('state', {
  default: 'default',
  hovered: 'hovered',
  active: 'active',
  disabled: 'disabled',
});
const icon = glyph(instance, 'icon');
const hasIcon = instance.getBoolean('hasIcon');
const description = instance.getString('description');
const hasDescription = instance.getBoolean('hasDescription');
const hasHint = instance.getBoolean('hasHint');
const children = instance.getString('children');

export default {
  example: code(
    jsx(
      'Command.Item',
      {
        value: raw('value'),
        disabled: state === 'disabled',
        icon: hasIcon && jsx('Icon', icon),
        description: hasDescription && description,
        hint: hasHint && slot(instance, 'hint'),
      },
      [children]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Command', hasIcon && 'Icon')],
  id: 'Components/Command/Item',
  metadata: { nestable: true },
};
