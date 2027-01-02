// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=42-58336
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Panel.tsx
// component=Panel.ButtonBlock
// From specs/Panel.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const children = instance.getString('children');

export default {
  example: code(jsx('Panel.ButtonBlock', {}, [children])),
  imports: [...from('@allxsmith/bestax-bulma', 'Panel')],
  id: 'Components/Panel/ButtonBlock',
  metadata: { nestable: true },
};
