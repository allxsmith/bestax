// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=23-14487
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/layout/Section.tsx
// component=Section
// From specs/Section.tsx by code-connect.mjs: change that, not this.
// In Figma only: viewport
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx(
      'Section',
      {
        size: instance.getEnum('size', {
          default: undefined,
          medium: 'medium',
          large: 'large',
        }),
      },
      [slot(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Section')],
  id: 'Layout/Section',
  metadata: { nestable: true },
};
