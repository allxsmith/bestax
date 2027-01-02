// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=36-19609
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Collapses.tsx
// component=Collapses.Collapse
// From specs/Collapses.tsx by code-connect.mjs: change that, not this.
// In Figma only: place, state
import figma from 'figma';
import { code, from, glyph, jsx, slot } from './jsx';

const instance = figma.selectedInstance;
const open = instance.getBoolean('open');
const trigger = instance.getString('trigger');
const icon = glyph(instance, 'icon');
const hasIcon = instance.getBoolean('hasIcon');

export default {
  example: code(
    jsx(
      'Collapses.Collapse',
      {
        defaultOpen: open,
        trigger: hasIcon ? jsx('', {}, [jsx('Icon', icon), trigger]) : trigger,
      },
      [slot(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Collapses', hasIcon && 'Icon')],
  id: 'Components/Collapses/Seamless item',
  metadata: { nestable: true },
};
