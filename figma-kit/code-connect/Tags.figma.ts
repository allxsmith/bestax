// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=27-56133
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Tags.tsx
// component=Tags
// From specs/Tags.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, parts } from './jsx';

const instance = figma.selectedInstance;
const hasAddons = instance.getBoolean('hasAddons');

export default {
  example: code(
    jsx(
      'Tags',
      {
        hasAddons,
        size: instance.getEnum('size', {
          default: undefined,
          medium: 'medium',
          large: 'large',
        }),
      },
      [parts(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Tags')],
  id: 'Elements/Tags',
  metadata: { nestable: true },
};
