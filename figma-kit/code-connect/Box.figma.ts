// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=23-2160
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Box.tsx
// component=Box
// From specs/Box.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw, slot } from './jsx';

const instance = figma.selectedInstance;
const hasShadow = instance.getBoolean('hasShadow');

export default {
  example: code(
    jsx(
      'Box',
      {
        hasShadow: !hasShadow && raw('false'),
        bgColor: instance.getEnum('bgColor', {
          default: undefined,
          'scheme-main-bis': 'scheme-main-bis',
          'scheme-main-ter': 'scheme-main-ter',
        }),
        p: instance.getEnum('p', {
          default: undefined,
          '0': '0',
          '3': '3',
          '4': '4',
          '5': '5',
          '6': '6',
        }),
      },
      [slot(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Box')],
  id: 'Elements/Box',
  metadata: { nestable: true },
};
