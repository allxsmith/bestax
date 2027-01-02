// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=60-88363
// source=https://github.com/allxsmith/bestax/blob/main/bestax-forms/src/forms/FormField.tsx
// component=FormField
// From specs/FormField.tsx by code-connect.mjs: change that, not this.
// In Figma only: invalid
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(jsx('FormField', { name: 'view', render: raw('render') })),
  imports: [...from('@allxsmith/bestax-forms', 'FormField')],
  id: 'Forms/FormField',
  metadata: { nestable: true },
};
