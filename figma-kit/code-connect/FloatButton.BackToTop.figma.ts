// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=21-11228
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/FloatButton.tsx
// component=FloatButton.BackToTop
// From specs/FloatButton.tsx by code-connect.mjs: change that, not this.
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
    jsx('FloatButton.BackToTop', {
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
  imports: [...from('@allxsmith/bestax-bulma', 'FloatButton')],
  id: 'Components/FloatButton/BackToTop',
  metadata: { nestable: true },
};
