// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=23-40128
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/TextArea.tsx
// component=TextArea
// From specs/TextArea.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, isOneOf, jsx } from './jsx';

const instance = figma.selectedInstance;
const state = instance.getEnum('state', {
  default: 'default',
  hovered: 'hovered',
  focused: 'focused',
  disabled: 'disabled',
  readOnly: 'readOnly',
  loading: 'loading',
  filled: 'filled',
});
const placeholder = instance.getString('placeholder');
const value = instance.getString('value');

export default {
  example: code(
    jsx('TextArea', {
      rows: 4,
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
      controlSize: instance.getEnum('size', {
        normal: undefined,
        small: 'small',
        medium: 'medium',
        large: 'large',
      }),
      isHovered: state === 'hovered',
      isFocused: state === 'focused',
      disabled: state === 'disabled',
      readOnly: state === 'readOnly',
      isLoading: state === 'loading',
      placeholder: !isOneOf(state, 'readOnly', 'filled') && placeholder,
      defaultValue: isOneOf(state, 'readOnly', 'filled') && value,
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'TextArea')],
  id: 'Form/TextArea',
  metadata: { nestable: true },
};
