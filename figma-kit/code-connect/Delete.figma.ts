// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=9-244
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Delete.tsx
// component=Delete
// From specs/Delete.tsx by code-connect.mjs: change that, not this.
// In Figma only: state=hovered, state=focused, state=active
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const state = instance.getEnum('state', {
  default: 'default',
  hovered: 'hovered',
  focused: 'focused',
  active: 'active',
  disabled: 'disabled',
});

export default {
  example: code(
    jsx('Delete', {
      size: instance.getEnum('size', {
        normal: undefined,
        small: 'small',
        medium: 'medium',
        large: 'large',
      }),
      disabled: state === 'disabled',
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Delete')],
  id: 'Elements/Delete',
  metadata: { nestable: true },
};
