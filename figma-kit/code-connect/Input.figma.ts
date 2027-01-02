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
const iconLeft = glyph(instance, 'iconLeft');
const hasIconLeft = instance.getBoolean('hasIconLeft');
const iconRight = glyph(instance, 'iconRight');
const hasIconRight = instance.getBoolean('hasIconRight');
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
      iconLeftName: hasIconLeft && iconLeft.name,
      iconRightName: hasIconRight && state !== 'loading' && iconRight.name,
      placeholder: state !== 'filled' && placeholder,
      defaultValue: state === 'filled' && value,
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Input')],
  id: 'Form/Input',
  metadata: { nestable: true },
};
