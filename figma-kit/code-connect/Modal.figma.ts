// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=15-250
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Modal.tsx
// component=Modal
// From specs/Modal.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, parts, raw, slot } from './jsx';

const instance = figma.selectedInstance;
const modalCardTitle = instance.getString('modalCardTitle');
const type = instance.getEnum('type', { card: 'card', content: 'content' });

export default {
  example: code(
    jsx(
      'Modal',
      {
        active: raw('active'),
        type: instance.getEnum('type', { card: 'card', content: 'content' }),
        onClose: raw('handleClose'),
        modalCardTitle: type === 'card' && modalCardTitle,
        modalCardFoot: type === 'card' && slot(instance, 'modalCardFoot'),
      },
      [
        type === 'card'
          ? slot(instance, 'children')
          : parts(instance, 'children'),
      ]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Modal')],
  id: 'Components/Modal',
  metadata: { nestable: true },
};
