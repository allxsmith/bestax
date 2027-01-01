// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=36-120285
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Figure.tsx
// component=Figure
// From specs/Figure.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;
const caption = instance.getString('caption');
const hasCaption = instance.getBoolean('hasCaption');

export default {
  example: code(
    jsx(
      'Figure',
      {
        textAlign: instance.getEnum('textAlign', {
          default: undefined,
          centered: 'centered',
          right: 'right',
        }),
      },
      [
        slot(instance, 'children'),
        hasCaption && jsx('Figure.Caption', { mt: '2' }, [caption]),
      ]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Figure')],
  id: 'Elements/Figure',
  metadata: { nestable: true },
};
