// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=27-52027
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Image.tsx
// component=Image
// From specs/Image.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const isRounded = instance.getBoolean('isRounded');

export default {
  example: code(
    jsx('Image', {
      src: raw('src'),
      alt: raw('alt'),
      size: instance.getEnum('size', {
        default: undefined,
        '16x16': '16x16',
        '24x24': '24x24',
        '32x32': '32x32',
        '48x48': '48x48',
        '64x64': '64x64',
        '96x96': '96x96',
        '128x128': '128x128',
        square: 'square',
        '1by1': '1by1',
        '5by4': '5by4',
        '4by3': '4by3',
        '3by2': '3by2',
        '5by3': '5by3',
        '16by9': '16by9',
        '2by1': '2by1',
        '3by1': '3by1',
        '4by5': '4by5',
        '3by4': '3by4',
        '2by3': '2by3',
        '3by5': '3by5',
        '9by16': '9by16',
        '1by2': '1by2',
        '1by3': '1by3',
      }),
      isRounded,
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Image')],
  id: 'Elements/Image',
  metadata: { nestable: true },
};
