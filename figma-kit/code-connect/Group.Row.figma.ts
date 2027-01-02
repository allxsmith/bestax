// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=23-19429
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/layout/Group.tsx
// component=Group
// From specs/Group.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx(
      'Group',
      {
        gap: instance.getEnum('gap', {
          default: undefined,
          '0': '0',
          '1': '1',
          '2': '2',
          '3': '3',
          '4': '4',
          '5': '5',
          '6': '6',
          '7': '7',
          '8': '8',
        }),
        alignItems: instance.getEnum('alignItems', {
          center: undefined,
          'flex-start': 'flex-start',
          'flex-end': 'flex-end',
          stretch: 'stretch',
        }),
        justifyContent: instance.getEnum('justifyContent', {
          default: undefined,
          center: 'center',
          'flex-end': 'flex-end',
          'space-between': 'space-between',
        }),
      },
      [slot(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Group')],
  id: 'Layout/Group/Row',
  metadata: { nestable: true },
};
