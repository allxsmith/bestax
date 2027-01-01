// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=36-120259
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Figure.tsx
// component=Figure.Caption
// From specs/Figure.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const children = instance.getString('children');

export default {
  example: code(
    jsx(
      'Figure.Caption',
      {
        textAlign: instance.getEnum('textAlign', {
          default: undefined,
          centered: 'centered',
          right: 'right',
        }),
        textSize: instance.getEnum('textSize', {
          default: undefined,
          '7': '7',
        }),
      },
      [children]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Figure')],
  id: 'Elements/Figure/Caption',
  metadata: { nestable: true },
};
