// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-113030
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Tour.tsx
// component=Tour
// From specs/Tour.tsx by code-connect.mjs: change that, not this.
// In Figma only: look=last
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const look = instance.getEnum('look', {
  overlay: 'overlay',
  last: 'last',
  noOverlay: 'noOverlay',
  beacon: 'beacon',
});

export default {
  example: code(
    jsx(
      'Tour',
      {
        open: raw('open'),
        onOpenChange: raw('handleOpenChange'),
        overlay: look === 'noOverlay' && raw('false'),
        mode: instance.getEnum('look', {
          overlay: undefined,
          last: undefined,
          noOverlay: undefined,
          beacon: 'beacon',
        }),
      },
      [raw('steps')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Tour')],
  id: 'Components/Tour',
  metadata: { nestable: true },
};
