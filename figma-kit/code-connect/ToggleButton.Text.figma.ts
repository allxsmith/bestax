// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-86939
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/ToggleButton.tsx
// component=ToggleButton
// From specs/ToggleButton.tsx by code-connect.mjs: change that, not this.
// In Figma only: state=active
import figma from 'figma';
import { code, from, glyph, jsx } from './jsx';

const instance = figma.selectedInstance;
const pressed = instance.getBoolean('pressed');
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

export default {
  example: code(
    jsx(
      'ToggleButton',
      {
        color: instance.getEnum('color', {
          link: undefined,
          primary: 'primary',
          info: 'info',
          success: 'success',
          warning: 'warning',
          danger: 'danger',
        }),
        pressed,
        size: instance.getEnum('size', {
          normal: undefined,
          small: 'small',
          medium: 'medium',
          large: 'large',
        }),
        isHovered: state === 'hovered',
        isFocused: state === 'focused',
        isDisabled: state === 'disabled',
        isLoading: state === 'loading',
      },
      [
        hasIconLeft && jsx('Icon', iconLeft),
        hasIconLeft ? jsx('span', {}, [children]) : children,
      ]
    )
  ),
  imports: [
    ...from('@allxsmith/bestax-bulma', hasIconLeft && 'Icon', 'ToggleButton'),
  ],
  id: 'Elements/ToggleButton/Text',
  metadata: { nestable: true },
};
