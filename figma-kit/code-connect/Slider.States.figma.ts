// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=27-72025
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Slider.tsx
// component=Slider
// From specs/Slider.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const state = instance.getEnum('state', {
  disabled: 'disabled',
  hovered: 'hovered',
  focused: 'focused',
});
const showOutput = instance.getBoolean('showOutput');

export default {
  example: code(
    jsx('Slider', {
      color: instance.getEnum('color', {
        default: undefined,
        primary: 'primary',
        link: 'link',
        info: 'info',
        success: 'success',
        warning: 'warning',
        danger: 'danger',
      }),
      disabled: state === 'disabled',
      defaultValue: instance.getEnum('value', {
        '50': 50,
        '0': 0,
        '25': 25,
        '75': 75,
        '100': 100,
      }),
      showOutput,
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Slider')],
  id: 'Form/Slider/States',
  metadata: { nestable: true },
};
