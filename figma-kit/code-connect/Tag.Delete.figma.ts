// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=9-778
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Tag.tsx
// component=Tag
// From specs/Tag.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const isRounded = instance.getBoolean('isRounded');

export default {
  example: code(
    jsx('Tag', {
      isDelete: true,
      size: instance.getEnum('size', {
        normal: undefined,
        medium: 'medium',
        large: 'large',
      }),
      isRounded,
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Tag')],
  id: 'Elements/Tag/Delete',
  metadata: { nestable: true },
};
