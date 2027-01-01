// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=21-11757
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/FloatButton.tsx
// component=FloatButton.SpeedDial
// From specs/FloatButton.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, parts } from './jsx';

const instance = figma.selectedInstance;
const showLabels = instance.getBoolean('showLabels');
const open = instance.getBoolean('open');

export default {
  example: code(
    jsx(
      'FloatButton.SpeedDial',
      {
        'aria-label': 'Create',
        icon: 'plus',
        color: 'primary',
        position: instance.getEnum('position', {
          'bottom-right': undefined,
          'bottom-left': 'bottom-left',
        }),
        direction: instance.getEnum('direction', {
          up: 'up',
          down: 'down',
          left: 'left',
          right: 'right',
        }),
        showLabels,
        defaultOpen: open,
      },
      [parts(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'FloatButton')],
  id: 'Components/FloatButton/SpeedDial',
  metadata: { nestable: true },
};
