// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=13-1388
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Table.tsx
// component=Table
// From specs/Table.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;
const isStriped = instance.getBoolean('isStriped');
const isBordered = instance.getBoolean('isBordered');
const isNarrow = instance.getBoolean('isNarrow');

export default {
  example: code(
    jsx('Table', { isFullwidth: true, isStriped, isBordered, isNarrow }, [
      jsx('Table.Thead', {}, [slot(instance, 'thead')]),
      jsx('Table.Tbody', {}, [slot(instance, 'children')]),
    ])
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Table')],
  id: 'Elements/Table',
  metadata: { nestable: true },
};
