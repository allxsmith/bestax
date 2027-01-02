// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=21-761
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Notification.tsx
// component=Notification
// From specs/Notification.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;
const variant = instance.getEnum('variant', {
  solid: 'solid',
  light: 'light',
  soft: 'soft',
});
const hasDelete = instance.getBoolean('hasDelete');

export default {
  example: code(
    jsx(
      'Notification',
      {
        color: instance.getEnum('color', {
          default: undefined,
          primary: 'primary',
          link: 'link',
          info: 'info',
          success: 'success',
          warning: 'warning',
          danger: 'danger',
          white: 'white',
          light: 'light',
          dark: 'dark',
          black: 'black',
        }),
        isLight: variant === 'light',
        isSoft: variant === 'soft',
        hasDelete,
      },
      [slot(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Notification')],
  id: 'Elements/Notification',
  metadata: { nestable: true },
};
