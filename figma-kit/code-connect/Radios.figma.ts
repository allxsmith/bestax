// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=27-61254
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Radios.tsx
// component=Radios
// From specs/Radios.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, parts } from './jsx';

const instance = figma.selectedInstance;
const disabled = instance.getBoolean('disabled');

export default {
  example: code(jsx('Radios', { disabled }, [parts(instance, 'children')])),
  imports: [...from('@allxsmith/bestax-bulma', 'Radios')],
  id: 'Form/Radios',
  metadata: { nestable: true },
};
