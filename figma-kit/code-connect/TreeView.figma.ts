// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=28-69115
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/TreeView.tsx
// component=TreeView
// From specs/TreeView.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx(
      'TreeView',
      {
        size: instance.getEnum('size', {
          normal: undefined,
          small: 'small',
          medium: 'medium',
          large: 'large',
        }),
        selectionMode: instance.getEnum('selectionMode', {
          none: undefined,
          single: 'single',
          checkbox: 'checkbox',
          'checkbox-independent': 'checkbox-independent',
        }),
      },
      [slot(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'TreeView')],
  id: 'Components/TreeView',
  metadata: { nestable: true },
};
