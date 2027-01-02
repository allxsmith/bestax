// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=10-3765
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Input.tsx
// component=Input
// From specs/Input.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, glyph, jsx } from './jsx';

const instance = figma.selectedInstance;
const state = instance.getEnum('state', {
  default: 'default',
  hovered: 'hovered',
  focused: 'focused',
  disabled: 'disabled',
  loading: 'loading',
  filled: 'filled',
});
const iconLeftGlyph = glyph(instance, 'icon left');
const iconLeft = instance.getBoolean('iconLeft');
const iconRightGlyph = glyph(instance, 'icon right');
const iconRight = instance.getBoolean('iconRight');
const placeholder = instance.getString('placeholder');
const value = instance.getString('value');

export default {
  example: code(
    jsx('Input', {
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
      controlSize: instance.getEnum('size', {
        normal: undefined,
        small: 'small',
        medium: 'medium',
        large: 'large',
      }),
      isHovered: state === 'hovered',
      isFocused: state === 'focused',
      disabled: state === 'disabled',
      isLoading: state === 'loading',
      iconLeftName: iconLeft && iconLeftGlyph.name,
      iconRightName: iconRight && state !== 'loading' && iconRightGlyph.name,
      placeholder: state !== 'filled' && placeholder,
      defaultValue: state === 'filled' && value,
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Input')],
  id: 'Form/Input',
  metadata: { nestable: true },
};
