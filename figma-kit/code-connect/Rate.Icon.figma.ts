// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-75386
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Rate.tsx
// component=Rate
// From specs/Rate.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, glyph, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const showScore = instance.getBoolean('showScore');
const showText = instance.getBoolean('showText');
const customText = instance.getString('customText');
const hasCustomText = instance.getBoolean('hasCustomText');
const icon1 = glyph(instance, 'icon 1');

export default {
  example: code(
    jsx('Rate', {
      showScore,
      showText,
      texts: showText && raw("['Poor', 'Fair', 'Good', 'Great', 'Excellent']"),
      customText: hasCustomText && customText,
      iconName: icon1.name,
      iconVariant: 'solid',
      color: instance.getEnum('color', {
        default: undefined,
        primary: 'primary',
        link: 'link',
        info: 'info',
        success: 'success',
        warning: 'warning',
        danger: 'danger',
      }),
      defaultValue: instance.getEnum('value', {
        '3': 3,
        '0': undefined,
        '1': 1,
        '2': 2,
        '4': 4,
        '5': 5,
      }),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Rate')],
  id: 'Form/Rate/Icon',
  metadata: { nestable: true },
};
