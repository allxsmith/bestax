// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=28-46821
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/layout/Media.tsx
// component=Media
// From specs/Media.tsx by code-connect.mjs: change that, not this.
// In Figma only: position
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;
const hasLeft = instance.getBoolean('hasLeft');
const hasRight = instance.getBoolean('hasRight');

export default {
  example: code(
    jsx('Media', {}, [
      hasLeft && jsx('Media.Left', {}, [slot(instance, 'left')]),
      jsx('Media.Content', {}, [slot(instance, 'content')]),
      hasRight && jsx('Media.Right', {}, [slot(instance, 'right')]),
    ])
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Media')],
  id: 'Layout/Media',
  metadata: { nestable: true },
};
