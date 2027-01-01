// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=42-57352
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Avatars.tsx
// component=Avatars
// From specs/Avatars.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, parts } from './jsx';

const instance = figma.selectedInstance;
const spaced = instance.getBoolean('spaced');

export default {
  example: code(
    jsx(
      'Avatars',
      {
        size: instance.getEnum('size', {
          '48x48': '48x48',
          '16x16': '16x16',
          '24x24': '24x24',
          '32x32': '32x32',
          '64x64': '64x64',
          '96x96': '96x96',
          '128x128': '128x128',
        }),
        spacing: instance.getEnum('spacing', {
          md: undefined,
          sm: 'sm',
          lg: 'lg',
        }),
        spaced,
        max: 3,
      },
      [parts(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Avatars')],
  id: 'Components/Avatars',
  metadata: { nestable: true },
};
