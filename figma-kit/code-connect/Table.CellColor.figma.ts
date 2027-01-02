// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=21-58133
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Table.tsx
// component=Table.Td
// From specs/Table.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const children = instance.getString('children');

export default {
  example: code(
    jsx(
      'Table.Td',
      {
        color: instance.getEnum('color', {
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
        isAligned: instance.getEnum('isAligned', {
          left: undefined,
          centered: 'centered',
          right: 'right',
        }),
      },
      [children]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Table')],
  id: 'Elements/Table/Cell/Color',
  metadata: { nestable: true },
};
