// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-83406
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/CopyButton.tsx
// component=CopyButton
// From specs/CopyButton.tsx by code-connect.mjs: change that, not this.
// In Figma only: state=copied
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const labelsCopy = instance.getString('labels.copy');
const labelsCopied = instance.getString('labels.copied');
const state = instance.getEnum('state', {
  default: 'default',
  hovered: 'hovered',
  focused: 'focused',
  active: 'active',
  disabled: 'disabled',
  loading: 'loading',
  copied: 'copied',
});

export default {
  example: code(
    jsx('CopyButton', {
      value: 'https://example.com',
      labels: {
        copy: labelsCopy !== 'Copy' && labelsCopy,
        copied: labelsCopied !== 'Copied' && labelsCopied,
      },
      color: instance.getEnum('color', {
        default: undefined,
        primary: 'primary',
        link: 'link',
        info: 'info',
        success: 'success',
        warning: 'warning',
        danger: 'danger',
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
  imports: [...from('@allxsmith/bestax-bulma', 'CopyButton')],
  id: 'Elements/CopyButton/Label',
  metadata: { nestable: true },
};
