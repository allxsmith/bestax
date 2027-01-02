// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=57-116507
// source=https://github.com/allxsmith/bestax/blob/main/bestax-forms/src/forms/Form.tsx
// component=Form
// From specs/Form.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, jsx, raw, slot } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx('Form', { form: raw('form'), onSubmit: raw('handleSubmit') }, [
      slot(instance, 'children'),
    ])
  ),
  imports: [...from('@allxsmith/bestax-forms', 'Form')],
  id: 'Forms/Form',
  metadata: { nestable: true },
};
