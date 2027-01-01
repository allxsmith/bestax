// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=64-44667
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/TreeSelect.tsx
// component=TreeSelect
// From specs/TreeSelect.tsx by code-connect.mjs: change that, not this.
// In Figma only: state=hovered, state=focused
import figma from 'figma';
import { code, from, isOneOf, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const placeholder = instance.getString('placeholder');
const state = instance.getEnum('state', {
  default: 'default',
  hovered: 'hovered',
  focused: 'focused',
  open: 'open',
  disabled: 'disabled',
  filled: 'filled',
});
const clearable = instance.getBoolean('clearable');

export default {
  example: code(
    jsx('TreeSelect', {
      placeholder: !isOneOf(state, 'open', 'filled') && placeholder,
      data: raw('data'),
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
      clearable,
      value: isOneOf(state, 'open', 'filled') && raw('value'),
      onChange: isOneOf(state, 'open', 'filled') && raw('handleChange'),
      defaultOpen: state === 'open',
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'TreeSelect')],
  id: 'Form/TreeSelect',
  metadata: { nestable: true },
};
