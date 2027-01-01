// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=37-51133
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/PasswordInput.tsx
// component=PasswordInput
// From specs/PasswordInput.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, isOneOf, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const placeholder = instance.getString('placeholder');
const state = instance.getEnum('state', {
  default: 'default',
  hovered: 'hovered',
  focused: 'focused',
  disabled: 'disabled',
  loading: 'loading',
  filled: 'filled',
  visible: 'visible',
});
const value = instance.getString('value');
const show = instance.getString('show');
const hide = instance.getString('hide');

export default {
  example: code(
    jsx('PasswordInput', {
      color: instance.getEnum('color', {
        default: undefined,
        primary: 'primary',
        link: 'link',
        info: 'info',
        success: 'success',
        warning: 'warning',
        danger: 'danger',
      }),
      placeholder: !isOneOf(state, 'filled', 'visible') && placeholder,
      isHovered: state === 'hovered',
      isFocused: state === 'focused',
      disabled: state === 'disabled',
      isLoading: state === 'loading',
      defaultVisible: state === 'visible',
      defaultValue: state === 'visible' && value,
      value: state === 'filled' && raw('value'),
      onChange: state === 'filled' && raw('handleChange'),
      labels: { show: show !== 'Show' && show, hide: hide !== 'Hide' && hide },
      variant: 'text',
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'PasswordInput')],
  id: 'Form/PasswordInput/Text',
  metadata: { nestable: true },
};
