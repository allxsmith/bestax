// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=45-116112
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/ScrollArea.tsx
// component=ScrollArea
// From specs/ScrollArea.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;
const orientation = instance.getEnum('orientation', {
  both: 'both',
  vertical: 'vertical',
  horizontal: 'horizontal',
});
const hasFade = instance.getBoolean('hasFade');

export default {
  example: code(
    jsx(
      'ScrollArea',
      {
        height: orientation === 'horizontal' ? 96 : 176,
        orientation: instance.getEnum('orientation', {
          both: undefined,
          vertical: 'vertical',
          horizontal: 'horizontal',
        }),
        showScrollbars: instance.getEnum('showScrollbars', {
          auto: undefined,
          hover: 'hover',
          always: 'always',
        }),
        hasFade,
      },
      [slot(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'ScrollArea')],
  id: 'Components/ScrollArea',
  metadata: { nestable: true },
};
