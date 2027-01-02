// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=28-67190
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/TreeView.tsx
// component=TreeView.Item
// From specs/TreeView.tsx by code-connect.mjs: change that, not this.
// In Figma only: size
import figma from 'figma';
import { code, from, jsx, raw, slot } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx('TreeView.Item', { value: raw('value'), label: raw('label') }, [
      slot(instance, 'children'),
    ])
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'TreeView')],
  id: 'Components/TreeView/Group',
  metadata: { nestable: true },
};
