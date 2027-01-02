// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=46-82733
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Pagination.tsx
// component=Pagination.Link
// From specs/Pagination.tsx by code-connect.mjs: change that, not this.
// In Figma only: size, rounded, state=hovered, state=focused, state=pressed
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const active = instance.getBoolean('active');
const state = instance.getEnum('state', {
  default: 'default',
  hovered: 'hovered',
  focused: 'focused',
  pressed: 'pressed',
  disabled: 'disabled',
});
const children = instance.getString('children');

export default {
  example: code(
    jsx('Pagination.Link', { active, disabled: state === 'disabled' }, [
      children,
    ])
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Pagination')],
  id: 'Components/Pagination/Link',
  metadata: { nestable: true },
};
