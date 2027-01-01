// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=10-1045
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Select.tsx
// component=Select
// From specs/Select.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, glyph, jsx } from './jsx';

const instance = figma.selectedInstance;
const state = instance.getEnum('state', {
  default: 'default',
  hovered: 'hovered',
  focused: 'focused',
  disabled: 'disabled',
  loading: 'loading',
});
const iconLeftGlyph = glyph(instance, 'icon left');
const iconLeft = instance.getBoolean('iconLeft');
const value = instance.getString('value');

export default {
  example: code(
    jsx(
      'Select',
      {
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
      },
      [jsx('option', {}, [value])]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Select')],
  id: 'Form/Select',
  metadata: { nestable: true },
};
