// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=21-10102
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/FloatButton.tsx
// component=FloatButton
// From specs/FloatButton.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, glyph, jsx, short } from './jsx';

const instance = figma.selectedInstance;
const icon = glyph(instance, 'icon');
const state = instance.getEnum('state', {
  default: 'default',
  hovered: 'hovered',
  focused: 'focused',
  active: 'active',
  disabled: 'disabled',
  loading: 'loading',
});

export default {
  example: code(
    jsx('FloatButton', {
      'aria-label': 'New message',
      icon: short(icon),
      color: instance.getEnum('color', {
        default: undefined,
        primary: 'primary',
        link: 'link',
        info: 'info',
        success: 'success',
        warning: 'warning',
        danger: 'danger',
        dark: 'dark',
      }),
      size: instance.getEnum('size', {
        normal: undefined,
        small: 'small',
        medium: 'medium',
        large: 'large',
      }),
      isHovered: state === 'hovered',
      isFocused: state === 'focused',
      isActive: state === 'active',
      isDisabled: state === 'disabled',
      isLoading: state === 'loading',
    })
  ),
  imports: [
    ...from('@allxsmith/bestax-bulma', 'FloatButton', icon.variant && 'Icon'),
  ],
  id: 'Components/FloatButton',
  metadata: { nestable: true },
};
