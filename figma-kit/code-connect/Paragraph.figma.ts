// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=23-2406
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Paragraph.tsx
// component=Paragraph
// From specs/Paragraph.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const children = instance.getString('children');

export default {
  example: code(
    jsx(
      'Paragraph',
      {
        textSize: instance.getEnum('textSize', {
          default: undefined,
          '1': '1',
          '2': '2',
          '3': '3',
          '4': '4',
          '5': '5',
          '6': '6',
          '7': '7',
        }),
        textWeight: instance.getEnum('textWeight', {
          default: undefined,
          medium: 'medium',
          semibold: 'semibold',
          bold: 'bold',
        }),
      },
      [children]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Paragraph')],
  id: 'Elements/Paragraph',
  metadata: { nestable: true },
};
