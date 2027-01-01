// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=37-12105
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Numberinput.tsx
// component=Numberinput
// From specs/Numberinput.tsx by code-connect.mjs: change that, not this.
// In Figma only: state=hovered, state=focused, state=atMin
import figma from 'figma';
import { code, from, jsx, number } from './jsx';

const instance = figma.selectedInstance;
const layout = instance.getEnum('layout', {
  spaced: 'spaced',
  compact: 'compact',
  stepper: 'stepper',
});
const value = instance.getString('value');
const state = instance.getEnum('state', {
  default: 'default',
  hovered: 'hovered',
  focused: 'focused',
  disabled: 'disabled',
  loading: 'loading',
  readOnly: 'readOnly',
  atMin: 'atMin',
});

export default {
  example: code(
    jsx('Numberinput', {
      compact: layout === 'compact',
      variant: instance.getEnum('layout', {
        spaced: undefined,
        compact: undefined,
        stepper: 'stepper',
      }),
      inputColor: instance.getEnum('inputColor', {
        default: undefined,
        primary: 'primary',
        link: 'link',
        info: 'info',
        success: 'success',
        warning: 'warning',
        danger: 'danger',
      }),
      min: 0,
      defaultValue: number(value),
      disabled: state === 'disabled',
      readOnly: state === 'readOnly',
      isLoading: state === 'loading',
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Numberinput')],
  id: 'Form/Numberinput/States',
  metadata: { nestable: true },
};
