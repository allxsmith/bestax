// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=27-66122
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Control.tsx
// component=Control
// From specs/Control.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;
const hasIconsLeft = instance.getBoolean('hasIconsLeft');
const hasIconsRight = instance.getBoolean('hasIconsRight');
const isLoading = instance.getBoolean('isLoading');

export default {
  example: code(
    jsx(
      'Control',
      {
        size: instance.getEnum('size', {
          normal: undefined,
          small: 'small',
          medium: 'medium',
          large: 'large',
        }),
        hasIconsLeft,
        hasIconsRight,
        isLoading,
      },
      [slot(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Control')],
  id: 'Form/Control',
  metadata: { nestable: true },
};
