// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=57-121556
// source=https://github.com/allxsmith/bestax/blob/main/bestax-forms/src/forms/FormSubmit.tsx
// component=FormSubmit
// From specs/FormSubmit.tsx by code-connect.mjs: change that, not this.
// In Figma only: state=submitting
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const state = instance.getEnum('state', {
  default: 'default',
  hovered: 'hovered',
  focused: 'focused',
  active: 'active',
  disabled: 'disabled',
  submitting: 'submitting',
});

export default {
  example: code(
    jsx(
      'FormSubmit',
      {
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
        isHovered: state === 'hovered',
        isFocused: state === 'focused',
        isActive: state === 'active',
        isDisabled: state === 'disabled',
      },
      ['Save']
    )
  ),
  imports: [...from('@allxsmith/bestax-forms', 'FormSubmit')],
  id: 'Forms/FormSubmit',
  metadata: { nestable: true },
};
