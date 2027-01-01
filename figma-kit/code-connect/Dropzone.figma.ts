// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=37-63225
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Dropzone.tsx
// component=Dropzone
// From specs/Dropzone.tsx by code-connect.mjs: change that, not this.
// In Figma only: state=hovered, state=focused, state=dragOver, state=reject
import figma from 'figma';
import { code, from, glyph, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const buttonLabel = instance.getString('buttonLabel');
const icon = glyph(instance, 'icon');
const hasIcon = instance.getBoolean('hasIcon');
const hint = instance.getString('hint');
const hasHint = instance.getBoolean('hasHint');
const state = instance.getEnum('state', {
  default: 'default',
  hovered: 'hovered',
  focused: 'focused',
  dragOver: 'dragOver',
  reject: 'reject',
  disabled: 'disabled',
});
const hasFiles = instance.getBoolean('hasFiles');

export default {
  example: code(
    jsx('Dropzone', {
      buttonLabel: buttonLabel !== 'Choose or drop files' && buttonLabel,
      multiple: true,
      icon: hasIcon && jsx('Icon', icon),
      hint: hasHint && hint,
      color: instance.getEnum('color', {
        default: undefined,
        primary: 'primary',
        link: 'link',
        info: 'info',
        success: 'success',
        warning: 'warning',
        danger: 'danger',
        black: 'black',
        dark: 'dark',
        light: 'light',
        white: 'white',
      }),
      size: instance.getEnum('size', {
        normal: undefined,
        small: 'small',
        medium: 'medium',
        large: 'large',
      }),
      disabled: state === 'disabled',
      files: hasFiles && raw('files'),
      onFilesChange: hasFiles && raw('handleFilesChange'),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Dropzone', hasIcon && 'Icon')],
  id: 'Form/Dropzone',
  metadata: { nestable: true },
};
