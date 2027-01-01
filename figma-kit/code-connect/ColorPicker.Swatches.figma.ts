// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=37-51940
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/ColorPicker.tsx
// component=ColorPicker.Swatches
// From specs/ColorPicker.tsx by code-connect.mjs: change that, not this.
// In Figma only: checked, disabled
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(jsx('ColorPicker.Swatches')),
  imports: [...from('@allxsmith/bestax-bulma', 'ColorPicker')],
  id: 'Form/ColorPicker/Swatches',
  metadata: { nestable: true },
};
