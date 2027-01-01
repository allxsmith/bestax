// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=37-17143
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/PasswordInput.tsx
// component=PasswordInput
// From specs/PasswordInput.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, glyph, isOneOf, jsx, raw } from './jsx';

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
const iconLeftGlyph = glyph(instance, 'icon left');
const iconLeft = instance.getBoolean('iconLeft');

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
      iconLeftName: iconLeft && iconLeftGlyph.name,
      size: instance.getEnum('size', {
        normal: undefined,
        small: 'small',
        medium: 'medium',
        large: 'large',
      }),
      controlSize: instance.getEnum('size', {
        normal: undefined,
        small: 'small',
        medium: 'medium',
        large: 'large',
      }),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'PasswordInput')],
  id: 'Form/PasswordInput',
  metadata: { nestable: true },
};
