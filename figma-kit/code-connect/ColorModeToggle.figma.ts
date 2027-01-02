// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=41-121389
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/ColorModeToggle.tsx
// component=ColorModeToggle
// From specs/ColorModeToggle.tsx by code-connect.mjs: change that, not this.
// In Figma only: scheme
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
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
    jsx('ColorModeToggle', {
      color: instance.getEnum('color', {
        default: undefined,
        primary: 'primary',
        link: 'link',
        white: 'white',
        light: 'light',
        dark: 'dark',
        text: 'text',
        ghost: 'ghost',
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
  imports: [...from('@allxsmith/bestax-bulma', 'ColorModeToggle')],
  id: 'Components/ColorModeToggle',
  metadata: { nestable: true },
};
