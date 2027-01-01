// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=23-38601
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
        hasAddons: instance.getEnum('hasAddons', {
          true: true,
          centered: 'centered',
          right: 'right',
        }),
      },
      [parts(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Field')],
  id: 'Form/Field/Addons',
  metadata: { nestable: true },
};
