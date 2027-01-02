// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=27-52948
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Divider.tsx
// component=Divider
// From specs/Divider.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx('Divider', {
      bgColor: instance.getEnum('bgColor', {
        default: undefined,
        primary: 'primary',
        link: 'link',
        info: 'info',
        success: 'success',
        warning: 'warning',
        danger: 'danger',
      }),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Divider')],
  id: 'Elements/Divider',
  metadata: { nestable: true },
};
