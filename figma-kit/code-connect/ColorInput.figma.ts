// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=42-90452
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/ColorInput.tsx
// component=ColorInput
// From specs/ColorInput.tsx by code-connect.mjs: change that, not this.
// In Figma only: state=hovered, state=focused
import figma from 'figma';
import { code, from, glyph, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const placeholder = instance.getString('placeholder');
const state = instance.getEnum('state', {
  default: 'default',
  empty: 'empty',
  hovered: 'hovered',
  focused: 'focused',
  disabled: 'disabled',
  readOnly: 'readOnly',
  loading: 'loading',
});
const value = instance.getString('value');
const triggerIcon = instance.getBoolean('triggerIcon');
const triggerIconGlyph = glyph(instance, 'trigger icon');

export default {
  example: code(
    jsx('ColorInput', {
      placeholder: state === 'empty' && placeholder,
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
      disabled: state === 'disabled',
      readOnly: state === 'readOnly',
      isLoading: state === 'loading',
      defaultValue: state !== 'empty' && value,
      triggerIcon: !(triggerIcon || state === 'loading') && raw('false'),
      triggerIconName:
        triggerIcon &&
        state !== 'loading' &&
        triggerIconGlyph.name !== 'chevron-down' &&
        triggerIconGlyph.name,
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'ColorInput')],
  id: 'Form/ColorInput',
  metadata: { nestable: true },
};
