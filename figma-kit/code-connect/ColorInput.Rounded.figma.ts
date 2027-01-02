// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=42-90761
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/ColorInput.tsx
// component=ColorInput
// From specs/ColorInput.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, glyph, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const value = instance.getString('value');
const triggerIcon = instance.getBoolean('triggerIcon');
const triggerIconName = glyph(instance, 'triggerIconName');

export default {
  example: code(
    jsx('ColorInput', {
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
      defaultValue: value,
      triggerIcon: !triggerIcon && raw('false'),
      triggerIconName:
        triggerIcon &&
        triggerIconName.name !== 'chevron-down' &&
        triggerIconName.name,
      isRounded: true,
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'ColorInput')],
  id: 'Form/ColorInput/Rounded',
  metadata: { nestable: true },
};
