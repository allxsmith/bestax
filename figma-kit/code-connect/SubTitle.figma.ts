// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=23-1907
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/SubTitle.tsx
// component=SubTitle
// From specs/SubTitle.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const hasSkeleton = instance.getBoolean('hasSkeleton');
const children = instance.getString('children');

export default {
  example: code(
    jsx(
      'SubTitle',
      {
        size: instance.getEnum('size', {
          default: undefined,
          '1': '1',
          '2': '2',
          '3': '3',
          '4': '4',
          '5': '5',
          '6': '6',
        }),
        hasSkeleton,
      },
      [children]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'SubTitle')],
  id: 'Elements/SubTitle',
  metadata: { nestable: true },
};
