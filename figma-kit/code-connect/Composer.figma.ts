// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-60875
// source=https://github.com/allxsmith/bestax/blob/main/bestax-ai/src/ai/Composer.tsx
// component=Composer
// From specs/Composer.tsx by code-connect.mjs: change that, not this.
// In Figma only: state=hovered, state=focused, state=dragging
import figma from 'figma';
import { code, from, isOneOf, jsx, raw, slot } from './jsx';

const instance = figma.selectedInstance;
const allowFiles = instance.getBoolean('allowFiles');
const placeholder = instance.getString('placeholder');
const state = instance.getEnum('state', {
  default: 'default',
  hovered: 'hovered',
  focused: 'focused',
  typing: 'typing',
  files: 'files',
  streaming: 'streaming',
  disabled: 'disabled',
  dragging: 'dragging',
  rejected: 'rejected',
});
const value = instance.getString('value');

export default {
  example: code(
    jsx('Composer', {
      allowFiles: !allowFiles && raw('false'),
      placeholder:
        !isOneOf(state, 'typing', 'files', 'disabled', 'rejected') &&
        placeholder,
      onSubmit: raw('handleSubmit'),
      onStop: state === 'streaming' && raw('handleStop'),
      toolbar: slot(instance, 'toolbar'),
      accept: state === 'rejected' && 'image/*,.pdf',
      defaultValue:
        isOneOf(state, 'typing', 'files', 'disabled', 'rejected') && value,
      defaultFiles: state === 'files' && raw('defaultFiles'),
      isStreaming: state === 'streaming',
      disabled: state === 'disabled',
    })
  ),
  imports: [...from('@allxsmith/bestax-ai', 'Composer')],
  id: 'AI/Composer',
  metadata: { nestable: true },
};
