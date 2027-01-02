// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=28-4631
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/RingProgress.tsx
// component=RingProgress
// From specs/RingProgress.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw, slot } from './jsx';

const instance = figma.selectedInstance;
const isRounded = instance.getBoolean('isRounded');
const hasChildren = instance.getBoolean('hasChildren');

export default {
  example: code(
    jsx(
      'RingProgress',
      {
        label: 'Storage',
        sections: raw('sections'),
        size: instance.getEnum('size', {
          default: undefined,
          small: 'small',
          medium: 'medium',
          large: 'large',
        }),
        isRounded,
      },
      [hasChildren && slot(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'RingProgress')],
  id: 'Elements/RingProgress/Sections',
  metadata: { nestable: true },
};
