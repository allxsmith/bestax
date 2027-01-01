// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=42-90980
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/ColorInput.tsx
// component=ColorInput
// From specs/ColorInput.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const alpha = instance.getBoolean('alpha');
const swatches = instance.getBoolean('swatches');
const eyeDropper = instance.getBoolean('eyeDropper');

export default {
  example: code(
    jsx('ColorInput', {
      alpha,
      swatches: swatches && 'bulma',
      eyeDropper,
      defaultValue: alpha ? 'hsla(202, 67%, 36%, 0.6)' : 'hsl(202, 67%, 36%)',
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'ColorInput')],
  id: 'Form/ColorInput/Panel',
  metadata: { nestable: true },
};
