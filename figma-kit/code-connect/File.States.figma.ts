// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-1665
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/File.tsx
// component=File
// From specs/File.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, glyph, jsx } from './jsx';

const instance = figma.selectedInstance;
const buttonLabel = instance.getString('buttonLabel');
const iconLeft = glyph(instance, 'iconLeft');
const hasIconLeft = instance.getBoolean('hasIconLeft');
const iconRight = glyph(instance, 'iconRight');
const hasIconRight = instance.getBoolean('hasIconRight');

export default {
  example: code(
    jsx('File', {
      buttonLabel: buttonLabel !== 'Choose a file…' && buttonLabel,
      iconLeft: hasIconLeft && jsx('Icon', iconLeft),
      iconRight: hasIconRight && jsx('Icon', iconRight),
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
    })
  ),
  imports: [
    ...from(
      '@allxsmith/bestax-bulma',
      'File',
      (hasIconLeft || hasIconRight) && 'Icon'
    ),
  ],
  id: 'Form/File/States',
  metadata: { nestable: true },
};
