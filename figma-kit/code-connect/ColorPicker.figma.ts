// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=37-52578
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/ColorPicker.tsx
// component=ColorPicker
// From specs/ColorPicker.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const alpha = instance.getBoolean('alpha');
const disabled = instance.getBoolean('disabled');
const eyeDropper = instance.getBoolean('eyeDropper');
const swatches = instance.getBoolean('swatches');

export default {
  example: code(
    jsx('ColorPicker', {
      defaultValue: alpha ? 'hsla(202, 67%, 36%, 0.6)' : 'hsl(202, 67%, 36%)',
      disabled,
      alpha,
      eyeDropper,
      swatches: swatches && 'bulma',
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'ColorPicker')],
  id: 'Form/ColorPicker',
  metadata: { nestable: true },
};
