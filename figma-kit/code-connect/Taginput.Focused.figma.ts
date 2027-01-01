// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=46-80005
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Taginput.tsx
// component=Taginput
// From specs/Taginput.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const placeholder = instance.getString('placeholder');

export default {
  example: code(
    jsx('Taginput', {
      placeholder,
      color: instance.getEnum('color', {
        default: undefined,
        primary: 'primary',
        link: 'link',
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
  imports: [...from('@allxsmith/bestax-bulma', 'Taginput')],
  id: 'Form/Taginput/Focused',
  metadata: { nestable: true },
};
