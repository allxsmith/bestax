// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=5-2226
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Button.tsx
// component=Button
// From specs/Button.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, glyph, jsx } from './jsx';

const instance = figma.selectedInstance;
const state = instance.getEnum('state', {
  default: 'default',
  hovered: 'hovered',
  focused: 'focused',
  active: 'active',
  disabled: 'disabled',
  loading: 'loading',
});
const iconLeftGlyph = glyph(instance, 'icon left');
const iconLeft = instance.getBoolean('iconLeft');
const children = instance.getString('children');
const iconRight = instance.getBoolean('iconRight');
const iconRightGlyph = glyph(instance, 'icon right');

export default {
  example: code(
    jsx(
      'Button',
      {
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
        isHovered: state === 'hovered',
        isFocused: state === 'focused',
        isActive: state === 'active',
        isDisabled: state === 'disabled',
        isLoading: state === 'loading',
      },
      [
        iconLeft && jsx('Icon', iconLeftGlyph),
        iconLeft || iconRight ? jsx('span', {}, [children]) : children,
        iconRight && jsx('Icon', iconRightGlyph),
      ]
    )
  ),
  imports: [
    ...from(
      '@allxsmith/bestax-bulma',
      'Button',
      (iconLeft || iconRight) && 'Icon'
    ),
  ],
  id: 'Elements/Button/Solid',
  metadata: { nestable: true },
};
