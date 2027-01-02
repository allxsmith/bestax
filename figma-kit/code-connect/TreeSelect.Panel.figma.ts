// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=64-45049
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/TreeSelect.tsx
// component=TreeSelect
// From specs/TreeSelect.tsx by code-connect.mjs: change that, not this.
// In Figma only: empty
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const searchable = instance.getBoolean('searchable');
const emptyMessage = instance.getString('emptyMessage');

export default {
  example: code(
    jsx('TreeSelect', {
      data: raw('data'),
      searchable,
      size: instance.getEnum('size', {
        normal: undefined,
        small: 'small',
        medium: 'medium',
        large: 'large',
      }),
      empty: emptyMessage,
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'TreeSelect')],
  id: 'Form/TreeSelect/Panel',
  metadata: { nestable: true },
};
