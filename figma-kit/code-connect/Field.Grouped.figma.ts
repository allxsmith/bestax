// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=23-38517
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Field.tsx
// component=Field
// From specs/Field.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, parts } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx(
      'Field',
      {
        grouped: instance.getEnum('grouped', {
          true: true,
          centered: 'centered',
          right: 'right',
          multiline: 'multiline',
        }),
      },
      [parts(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Field')],
  id: 'Form/Field/Grouped',
  metadata: { nestable: true },
};
