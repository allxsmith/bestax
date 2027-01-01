// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=37-93661
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Command.tsx
// component=Command.Dialog
// From specs/Command.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx('Command.Dialog', {
      shortcut: 'mod+k',
      placeholder: 'Search or run a command',
      actions: raw('actions'),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Command')],
  id: 'Components/Command/Dialog',
  metadata: { nestable: true },
};
