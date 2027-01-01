// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=28-31510
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Fieldset.tsx
// component=Fieldset
// From specs/Fieldset.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;
const legend = instance.getString('legend');
const hasLegend = instance.getBoolean('hasLegend');
const message = instance.getString('message');
const hasMessage = instance.getBoolean('hasMessage');

export default {
  example: code(
    jsx(
      'Fieldset',
      {
        variant: instance.getEnum('variant', {
          default: undefined,
          filled: 'filled',
          unstyled: 'unstyled',
        }),
        legend: hasLegend && legend,
        message: hasMessage && message,
        messageColor:
          hasMessage &&
          instance.getEnum('messageColor', {
            default: undefined,
            primary: 'primary',
            link: 'link',
            info: 'info',
            success: 'success',
            warning: 'warning',
            danger: 'danger',
          }),
      },
      [slot(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Fieldset')],
  id: 'Form/Fieldset',
  metadata: { nestable: true },
};
