// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=49-115008
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Autocomplete.tsx
// component=Autocomplete
// From specs/Autocomplete.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const empty = instance.getBoolean('empty');
const header = instance.getString('header');
const hasHeader = instance.getBoolean('hasHeader');
const footer = instance.getString('footer');
const hasFooter = instance.getBoolean('hasFooter');

export default {
  example: code(
    jsx('Autocomplete', {
      size: instance.getEnum('size', {
        normal: undefined,
        small: 'small',
        medium: 'medium',
        large: 'large',
      }),
      data: raw('data'),
      defaultValue: empty && raw('defaultValue'),
      header: hasHeader && header,
      footer: hasFooter && footer,
      empty: 'No cities match',
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Autocomplete')],
  id: 'Form/Autocomplete/Menu',
  metadata: { nestable: true },
};
