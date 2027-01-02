// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=49-114925
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Autocomplete.tsx
// component=Autocomplete
// From specs/Autocomplete.tsx by code-connect.mjs: change that, not this.
// In Figma only: state=hovered, state=focused
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const placeholder = instance.getString('placeholder');
const state = instance.getEnum('state', {
  default: 'default',
  hovered: 'hovered',
  focused: 'focused',
  disabled: 'disabled',
  loading: 'loading',
  filled: 'filled',
});
const clearable = instance.getBoolean('clearable');
const value = instance.getString('value');

export default {
  example: code(
    jsx('Autocomplete', {
      data: raw('data'),
      placeholder: state !== 'filled' && placeholder,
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
      disabled: state === 'disabled',
      loading: state === 'loading',
      clearable,
      defaultValue: state === 'filled' && value,
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Autocomplete')],
  id: 'Form/Autocomplete',
  metadata: { nestable: true },
};
