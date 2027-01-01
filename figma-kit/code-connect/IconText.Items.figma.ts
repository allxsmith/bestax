// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=21-236
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/IconText.tsx
// component=IconText
// From specs/IconText.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, glyph, jsx } from './jsx';

const instance = figma.selectedInstance;
const icon1 = glyph(instance, 'icon 1');
const text1 = instance.getString('text 1');
const icon2 = glyph(instance, 'icon 2');
const item2Icon = instance.getBoolean('item 2 icon');
const text2 = instance.getString('text 2');
const item2Text = instance.getBoolean('item 2 text');
const icon3 = glyph(instance, 'icon 3');
const item3Icon = instance.getBoolean('item 3 icon');
const text3 = instance.getString('text 3');
const item3Text = instance.getBoolean('item 3 text');

export default {
  example: code(
    jsx('IconText', {
      color: instance.getEnum('color', {
        default: undefined,
        primary: 'primary',
        link: 'link',
        info: 'info',
        success: 'success',
        warning: 'warning',
        danger: 'danger',
      }),
      items: [
        { iconProps: { name: icon1.name }, text: text1 },
        item2Text && {
          iconProps: item2Icon && { name: icon2.name },
          text: text2,
        },
        item3Text && {
          iconProps: item3Icon && { name: icon3.name },
          text: text3,
        },
      ],
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'IconText')],
  id: 'Elements/IconText/Items',
  metadata: { nestable: true },
};
