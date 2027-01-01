// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=28-33859
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Slider.tsx
// component=Slider
// From specs/Slider.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, number } from './jsx';

const instance = figma.selectedInstance;
const disabled = instance.getBoolean('disabled');
const outputLow = instance.getString('output low');
const outputHigh = instance.getString('output high');
const showOutput = instance.getBoolean('showOutput');

export default {
  example: code(
    jsx('Slider', {
      range: true,
      color: instance.getEnum('color', {
        default: undefined,
        primary: 'primary',
        link: 'link',
        info: 'info',
        success: 'success',
        warning: 'warning',
        danger: 'danger',
      }),
      size: instance.getEnum('size', {
        normal: undefined,
        small: 'small',
        medium: 'medium',
        large: 'large',
      }),
      disabled,
      defaultValue: [number(outputLow), number(outputHigh)],
      showOutput,
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Slider')],
  id: 'Form/Slider/Range',
  metadata: { nestable: true },
};
