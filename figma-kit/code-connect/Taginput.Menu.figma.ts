// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=49-117213
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Taginput.tsx
// component=Taginput
// From specs/Taginput.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx('Taginput', {
      size: instance.getEnum('size', {
        normal: undefined,
        small: 'small',
        medium: 'medium',
        large: 'large',
      }),
      data: raw('data'),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Taginput')],
  id: 'Form/Taginput/Menu',
  metadata: { nestable: true },
};
