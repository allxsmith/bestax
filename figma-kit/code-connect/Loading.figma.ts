// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=46-81992
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Loading.tsx
// component=Loading
// From specs/Loading.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const canCancel = instance.getBoolean('canCancel');
const children = instance.getString('children');
const hasText = instance.getBoolean('hasText');

export default {
  example: code(
    jsx(
      'Loading',
      {
        active: raw('active'),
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
        overlay: instance.getEnum('overlay', {
          default: undefined,
          light: 'light',
          dark: 'dark',
          opaque: 'opaque',
        }),
        canCancel,
      },
      [hasText && children]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Loading')],
  id: 'Components/Loading',
  metadata: { nestable: true },
};
