// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=254-4219
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Table.tsx
// component=Table.Td
// From specs/Table.tsx by code-connect.mjs: change that, not this.
// In Figma only: isNarrow, isBordered, isSelected
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx(
      'Table.Td',
      {
        isAligned: instance.getEnum('isAligned', {
          left: undefined,
          centered: 'centered',
          right: 'right',
        }),
      },
      [slot(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Table')],
  id: 'Elements/Table/Cell/Content',
  metadata: { nestable: true },
};
