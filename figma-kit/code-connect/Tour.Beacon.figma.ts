// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-112516
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Tour.tsx
// component=Tour
// From specs/Tour.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx(
      'Tour',
      {
        open: raw('open'),
        onOpenChange: raw('handleOpenChange'),
        mode: 'beacon',
      },
      [raw('steps')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Tour')],
  id: 'Components/Tour/Beacon',
  metadata: { nestable: true },
};
