// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=26-10050
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Collapse.tsx
// component=Collapse
// From specs/Collapse.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, glyph, jsx, parts } from './jsx';

const instance = figma.selectedInstance;
const open = instance.getBoolean('open');
const bordered = instance.getBoolean('bordered');
const trigger = instance.getString('trigger');
const icon = glyph(instance, 'icon');
const hasIcon = instance.getBoolean('hasIcon');

export default {
  example: code(
    jsx(
      'Collapse',
      {
        defaultOpen: open,
        bordered,
        position: instance.getEnum('position', {
          top: undefined,
          bottom: 'bottom',
        }),
        triggerClassName: bordered && 'p-4',
        contentClassName: bordered ? 'p-4' : 'py-2',
        trigger: hasIcon ? jsx('', {}, [jsx('Icon', icon), trigger]) : trigger,
      },
      [parts(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Collapse', hasIcon && 'Icon')],
  id: 'Components/Collapse',
  metadata: { nestable: true },
};
