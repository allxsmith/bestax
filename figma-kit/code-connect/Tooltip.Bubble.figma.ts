// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-122469
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Tooltip.tsx
// component=Tooltip
// From specs/Tooltip.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const square = instance.getBoolean('square');

export default {
  example: code(
    jsx(
      'Tooltip',
      {
        label,
        color: instance.getEnum('color', {
          default: undefined,
          primary: 'primary',
          link: 'link',
          info: 'info',
          success: 'success',
          warning: 'warning',
          danger: 'danger',
          dark: 'dark',
          light: 'light',
        }),
        size: instance.getEnum('size', {
          normal: undefined,
          small: 'small',
          medium: 'medium',
          large: 'large',
        }),
        square,
        position: instance.getEnum('position', {
          top: undefined,
          bottom: 'bottom',
          left: 'left',
          right: 'right',
        }),
      },
      [raw('children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Tooltip')],
  id: 'Components/Tooltip/Bubble',
  metadata: { nestable: true },
};
