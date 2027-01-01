// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=41-118296
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Timeline.tsx
// component=Timeline
// From specs/Timeline.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, parts, raw } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx(
      'Timeline',
      {
        align: instance.getEnum('align', {
          start: undefined,
          end: 'end',
          alternate: 'alternate',
        }),
        color: instance.getEnum('color', {
          default: undefined,
          primary: 'primary',
          link: 'link',
          info: 'info',
          success: 'success',
          warning: 'warning',
          danger: 'danger',
        }),
        active: raw('active'),
      },
      [parts(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Timeline')],
  id: 'Components/Timeline',
  metadata: { nestable: true },
};
