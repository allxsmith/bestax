// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=37-92591
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Command.tsx
// component=Command.Group
// From specs/Command.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, parts, slot } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const divider = instance.getBoolean('divider');

export default {
  example: code(
    jsx('Command.Group', { label }, [
      divider ? parts(instance, 'children') : slot(instance, 'children'),
    ])
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Command')],
  id: 'Components/Command/Group',
  metadata: { nestable: true },
};
