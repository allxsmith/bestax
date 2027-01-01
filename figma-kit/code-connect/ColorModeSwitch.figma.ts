// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=37-71269
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/ColorModeSwitch.tsx
// component=ColorModeSwitch
// From specs/ColorModeSwitch.tsx by code-connect.mjs: change that, not this.
// In Figma only: colorMode
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const showLabel = instance.getBoolean('showLabel');

export default {
  example: code(
    jsx('ColorModeSwitch', {
      showLabel: !showLabel && raw('false'),
      color: instance.getEnum('color', {
        link: undefined,
        primary: 'primary',
        info: 'info',
        success: 'success',
        warning: 'warning',
        danger: 'danger',
      }),
      size: instance.getEnum('size', {
        normal: undefined,
        small: 'small',
        medium: 'medium',
        large: 'large',
      }),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'ColorModeSwitch')],
  id: 'Components/ColorModeSwitch',
  metadata: { nestable: true },
};
