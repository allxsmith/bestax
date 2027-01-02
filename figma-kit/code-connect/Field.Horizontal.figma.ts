// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=23-38412
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Field.tsx
// component=Field
// From specs/Field.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const hasLabel = instance.getBoolean('hasLabel');

export default {
  example: code(
    jsx(
      'Field',
      {
        horizontal: true,
        label: hasLabel && label,
        labelSize: instance.getEnum('labelSize', {
          normal: undefined,
          small: 'small',
          medium: 'medium',
          large: 'large',
        }),
      },
      [slot(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Field')],
  id: 'Form/Field/Horizontal',
  metadata: { nestable: true },
};
