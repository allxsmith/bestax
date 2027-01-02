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
const iconLeft = glyph(instance, 'iconLeft');
const hasIconLeft = instance.getBoolean('hasIconLeft');
const children = instance.getString('children');
const hasIconRight = instance.getBoolean('hasIconRight');
const iconRight = glyph(instance, 'iconRight');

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
        hasIconLeft && jsx('Icon', iconLeft),
        hasIconLeft || hasIconRight ? jsx('span', {}, [children]) : children,
        hasIconRight && jsx('Icon', iconRight),
      ]
    )
  ),
  imports: [
    ...from(
      '@allxsmith/bestax-bulma',
      (hasIconLeft || hasIconRight) && 'Icon',
      'LinkButton'
    ),
  ],
  id: 'Elements/LinkButton/Underline',
  metadata: { nestable: true },
};
