// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=36-118537
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Content.tsx
// component=Content
// From specs/Content.tsx by code-connect.mjs: change that, not this.
// In Figma only: size=normal
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx(
      'Content',
      {
        size: instance.getEnum('size', {
          default: undefined,
          small: 'small',
          normal: undefined,
          medium: 'medium',
          large: 'large',
        }),
      },
      [slot(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Content')],
  id: 'Elements/Content',
  metadata: { nestable: true },
};
