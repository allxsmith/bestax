// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=27-54086
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/DescriptionList.tsx
// component=DescriptionList
// From specs/DescriptionList.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, parts } from './jsx';

const instance = figma.selectedInstance;
const hasDividers = instance.getBoolean('hasDividers');

export default {
  example: code(
    jsx(
      'DescriptionList',
      {
        orientation: instance.getEnum('orientation', {
          default: undefined,
          horizontal: 'horizontal',
          vertical: 'vertical',
        }),
        hasDividers,
      },
      [parts(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'DescriptionList')],
  id: 'Elements/DescriptionList',
  metadata: { nestable: true },
};
