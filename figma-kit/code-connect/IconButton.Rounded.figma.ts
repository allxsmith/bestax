// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=28-8644
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/IconButton.tsx
// component=IconButton
// From specs/IconButton.tsx by code-connect.mjs: change that, not this.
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
    jsx('IconButton', {
      icon: short(icon),
      'aria-label': 'Favorite',
      color: instance.getEnum('color', {
        default: undefined,
        primary: 'primary',
        link: 'link',
        info: 'info',
        success: 'success',
        warning: 'warning',
        danger: 'danger',
        white: 'white',
        light: 'light',
        dark: 'dark',
        black: 'black',
      }),
      size: instance.getEnum('size', {
        normal: undefined,
        small: 'small',
        medium: 'medium',
        large: 'large',
      }),
      isRounded: true,
      isHovered: state === 'hovered',
      isFocused: state === 'focused',
      isActive: state === 'active',
      isDisabled: state === 'disabled',
      isLoading: state === 'loading',
    })
  ),
  imports: [
    ...from('@allxsmith/bestax-bulma', 'IconButton', icon.variant && 'Icon'),
  ],
  id: 'Elements/IconButton/Rounded',
  metadata: { nestable: true },
};
