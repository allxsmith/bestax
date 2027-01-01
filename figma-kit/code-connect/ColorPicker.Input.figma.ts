// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=37-52061
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/ColorPicker.tsx
// component=ColorPicker.Input
// From specs/ColorPicker.tsx by code-connect.mjs: change that, not this.
// In Figma only: alpha, eyeDropper, state
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(jsx('ColorPicker.Input')),
  imports: [...from('@allxsmith/bestax-bulma', 'ColorPicker')],
  id: 'Form/ColorPicker/Input',
  metadata: { nestable: true },
};
