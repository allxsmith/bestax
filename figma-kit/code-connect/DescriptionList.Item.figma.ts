// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=27-53947
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/DescriptionList.tsx
// component=DescriptionList.Item
// From specs/DescriptionList.tsx by code-connect.mjs: change that, not this.
// In Figma only: orientation, hasDividers
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');

export default {
  example: code(
    jsx('DescriptionList.Item', { label, value: slot(instance, 'value') })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'DescriptionList')],
  id: 'Elements/DescriptionList/Item',
  metadata: { nestable: true },
};
