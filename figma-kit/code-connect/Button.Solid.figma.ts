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
const iconLeft = glyph(instance, 'iconLeft');
const hasIconLeft = instance.getBoolean('hasIconLeft');
const children = instance.getString('children');
const hasIconRight = instance.getBoolean('hasIconRight');
const iconRight = glyph(instance, 'iconRight');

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
        hasIconLeft && jsx('Icon', iconLeft),
        hasIconLeft || hasIconRight ? jsx('span', {}, [children]) : children,
        hasIconRight && jsx('Icon', iconRight),
      ]
    )
  ),
  imports: [
    ...from(
      '@allxsmith/bestax-bulma',
      'Button',
      (hasIconLeft || hasIconRight) && 'Icon'
    ),
  ],
  id: 'Elements/Button/Solid',
  metadata: { nestable: true },
};
