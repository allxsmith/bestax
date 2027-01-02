// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=27-61134
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/RingProgress.tsx
// component=RingProgress
// From specs/RingProgress.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;
const isRounded = instance.getBoolean('isRounded');
const hasChildren = instance.getBoolean('hasChildren');

export default {
  example: code(
    jsx(
      'RingProgress',
      {
        label: 'Progress',
        value: instance.getEnum('value', {
          '75': 75,
          '0': 0,
          '25': 25,
          '50': 50,
          '100': 100,
        }),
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
          default: undefined,
          small: 'small',
          medium: 'medium',
          large: 'large',
        }),
        isRounded,
      },
      [hasChildren && slot(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'RingProgress')],
  id: 'Elements/RingProgress',
  metadata: { nestable: true },
};
