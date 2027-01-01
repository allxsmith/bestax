// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=53-40628
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Combobox.tsx
// component=Combobox
// From specs/Combobox.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const disabled = instance.getBoolean('disabled');
const multiple = instance.getBoolean('multiple');

export default {
  example: code(
    jsx('Combobox', {
      size: instance.getEnum('size', {
        normal: undefined,
        small: 'small',
        medium: 'medium',
        large: 'large',
      }),
      disabled,
      multiple,
      data: multiple
        ? raw('data')
        : raw("['Iceland', 'India', 'Ireland', 'Italy']"),
      defaultValue: multiple && raw("['bug', 'docs']"),
      placeholder: multiple ? 'Find a label' : 'Pick a country',
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Combobox')],
  id: 'Form/Combobox',
  metadata: { nestable: true },
};
