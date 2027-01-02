// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=64-50148
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Cascader.tsx
// component=Cascader
// From specs/Cascader.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const searchable = instance.getBoolean('searchable');

export default {
  example: code(
    jsx('Cascader', {
      searchable,
      size: instance.getEnum('size', {
        normal: undefined,
        small: 'small',
        medium: 'medium',
        large: 'large',
      }),
      data: raw('data'),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Cascader')],
  id: 'Form/Cascader/Panel',
  metadata: { nestable: true },
};
