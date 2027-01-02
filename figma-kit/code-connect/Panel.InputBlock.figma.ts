// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=42-58306
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Panel.tsx
// component=Panel.InputBlock
// From specs/Panel.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const placeholder = instance.getString('placeholder');

export default {
  example: code(jsx('Panel.InputBlock', { placeholder })),
  imports: [...from('@allxsmith/bestax-bulma', 'Panel')],
  id: 'Components/Panel/InputBlock',
  metadata: { nestable: true },
};
