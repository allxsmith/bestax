// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-81364
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Buttons.tsx
// component=Buttons
// From specs/Buttons.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, parts } from './jsx';

const instance = figma.selectedInstance;
const hasAddons = instance.getBoolean('hasAddons');
const align = instance.getEnum('align', {
  default: 'default',
  isCentered: 'isCentered',
  isRight: 'isRight',
});

export default {
  example: code(
    jsx(
      'Buttons',
      {
        hasAddons,
        isCentered: align === 'isCentered',
        isRight: align === 'isRight',
        size: instance.getEnum('size', {
          default: undefined,
          small: 'small',
          medium: 'medium',
          large: 'large',
        }),
      },
      [parts(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Buttons')],
  id: 'Elements/Buttons',
  metadata: { nestable: true },
};
