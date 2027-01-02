// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-77173
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/CheckboxCard.tsx
// component=CheckboxCard
// From specs/CheckboxCard.tsx by code-connect.mjs: change that, not this.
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
const checked = instance.getEnum('checked', {
  false: 'false',
  true: 'true',
  indeterminate: 'indeterminate',
});
const title = instance.getString('title');
const description = instance.getString('description');
const hasDescription = instance.getBoolean('hasDescription');
const hasChildren = instance.getBoolean('hasChildren');

export default {
  example: code(
    jsx(
      'CheckboxCard',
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
        defaultChecked: checked === 'true',
        indeterminate: checked === 'indeterminate',
        title,
        description: hasDescription && description,
      },
      [hasChildren && slot(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'CheckboxCard')],
  id: 'Form/CheckboxCard',
  metadata: { nestable: true },
};
