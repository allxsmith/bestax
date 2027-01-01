// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=37-49462
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/LinkButton.tsx
// component=LinkButton
// From specs/LinkButton.tsx by code-connect.mjs: change that, not this.
// In Figma only: state=hovered, state=focused, state=active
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
      'LinkButton',
      {
        variant: 'underline',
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
      (iconLeft || iconRight) && 'Icon',
      'LinkButton'
    ),
  ],
  id: 'Elements/LinkButton/Underline',
  metadata: { nestable: true },
};
