// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=9-342
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Card.tsx
// component=Card
// From specs/Card.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw, slot } from './jsx';

const instance = figma.selectedInstance;
const hasShadow = instance.getBoolean('hasShadow');
const header = instance.getString('header');
const hasHeader = instance.getBoolean('hasHeader');
const hasHeaderIcon = instance.getBoolean('hasHeaderIcon');
const hasFooter = instance.getBoolean('hasFooter');
const hasImage = instance.getBoolean('hasImage');

export default {
  example: code(
    jsx(
      'Card',
      {
        hasShadow: !hasShadow && raw('false'),
        header: hasHeader && header,
        headerIcon:
          hasHeaderIcon &&
          jsx('Card.Header.Icon', {}, [jsx('Icon', { name: 'angle-down' })]),
        footer: hasFooter && slot(instance, 'footer'),
        image: hasImage && raw('image'),
      },
      [slot(instance, 'children')]
    )
  ),
  imports: [
    ...from('@allxsmith/bestax-bulma', 'Card', hasHeaderIcon && 'Icon'),
  ],
  id: 'Components/Card',
  metadata: { nestable: true },
};
