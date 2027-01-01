// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=45-111416
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Affix.tsx
// component=Affix
// From specs/Affix.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx(
      'Affix',
      {
        position: instance.getEnum('position', {
          'bottom-right': undefined,
          'bottom-left': 'bottom-left',
          'top-right': 'top-right',
          'top-left': 'top-left',
        }),
      },
      [slot(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Affix')],
  id: 'Components/Affix',
  metadata: { nestable: true },
};
