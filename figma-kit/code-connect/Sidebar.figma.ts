// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-15842
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Sidebar.tsx
// component=Sidebar
// From specs/Sidebar.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const overlay = instance.getBoolean('overlay');

export default {
  example: code(
    jsx(
      'Sidebar',
      {
        isOpen: raw('isOpen'),
        onClose: raw('handleClose'),
        overlay: !overlay && raw('false'),
        position: instance.getEnum('position', {
          left: undefined,
          right: 'right',
        }),
      },
      [raw('children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Sidebar')],
  id: 'Components/Sidebar',
  metadata: { nestable: true },
};
