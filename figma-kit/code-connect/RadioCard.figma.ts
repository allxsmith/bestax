// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-78427
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/RadioCard.tsx
// component=RadioCard
// From specs/RadioCard.tsx by code-connect.mjs: change that, not this.
// In Figma only: state=hovered, state=focused
import figma from 'figma';
import { code, from, jsx, raw, slot } from './jsx';

const instance = figma.selectedInstance;
const hasIndicator = instance.getBoolean('hasIndicator');
const state = instance.getEnum('state', {
  default: 'default',
  hovered: 'hovered',
  focused: 'focused',
  disabled: 'disabled',
});
const checked = instance.getBoolean('checked');
const title = instance.getString('title');
const description = instance.getString('description');
const hasDescription = instance.getBoolean('hasDescription');
const hasChildren = instance.getBoolean('hasChildren');

export default {
  example: code(
    jsx(
      'RadioCard',
      {
        hasIndicator: !hasIndicator && raw('false'),
        color: instance.getEnum('color', {
          default: undefined,
          primary: 'primary',
          link: 'link',
          info: 'info',
          success: 'success',
          warning: 'warning',
          danger: 'danger',
        }),
        disabled: state === 'disabled',
        defaultChecked: checked,
        title,
        description: hasDescription && description,
      },
      [hasChildren && slot(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'RadioCard')],
  id: 'Form/RadioCard',
  metadata: { nestable: true },
};
