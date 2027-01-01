// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=42-58073
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Panel.tsx
// component=Panel.Heading
// From specs/Panel.tsx by code-connect.mjs: change that, not this.
// In Figma only: color
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const children = instance.getString('children');

export default {
  example: code(jsx('Panel.Heading', {}, [children])),
  imports: [...from('@allxsmith/bestax-bulma', 'Panel')],
  id: 'Components/Panel/Heading',
  metadata: { nestable: true },
};
