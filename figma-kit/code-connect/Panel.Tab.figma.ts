// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=42-58118
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Panel.tsx
// component=Panel
// From specs/Panel.tsx by code-connect.mjs: change that, not this.
// In Figma only: color, state=focused
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const state = instance.getEnum('state', {
  default: 'default',
  focused: 'focused',
  active: 'active',
});
const children = instance.getString('children');

export default {
  example: code(
    jsx('a', { href: '#', className: state === 'active' && 'is-active' }, [
      children,
    ])
  ),
  imports: [],
  id: 'Components/Panel/Tab',
  metadata: { nestable: true },
};
