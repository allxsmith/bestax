// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=23-38266
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Field.tsx
// component=Field
// From specs/Field.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const hasLabel = instance.getBoolean('hasLabel');
const message = instance.getString('message');
const hasMessage = instance.getBoolean('hasMessage');

export default {
  example: code(
    jsx('Field', { label: hasLabel && label }, [
      slot(instance, 'children'),
      hasMessage &&
        jsx(
          'p',
          {
            className: instance.getEnum('messageColor', {
              default: 'help',
              primary: 'help is-primary',
              link: 'help is-link',
              info: 'help is-info',
              success: 'help is-success',
              warning: 'help is-warning',
              danger: 'help is-danger',
            }),
          },
          [message]
        ),
    ])
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Field')],
  id: 'Form/Field',
  metadata: { nestable: true },
};
