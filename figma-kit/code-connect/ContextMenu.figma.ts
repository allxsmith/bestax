// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=28-77622
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/ContextMenu.tsx
// component=ContextMenu
// From specs/ContextMenu.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, parts, raw } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx('ContextMenu', { trigger: raw('trigger') }, [
      parts(instance, 'children'),
    ])
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'ContextMenu')],
  id: 'Components/ContextMenu',
  metadata: { nestable: true },
};
