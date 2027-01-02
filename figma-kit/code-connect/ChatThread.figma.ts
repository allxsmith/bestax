// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=45-99986
// source=https://github.com/allxsmith/bestax/blob/main/bestax-ai/src/ai/ChatThread.tsx
// component=ChatThread
// From specs/ChatThread.tsx by code-connect.mjs: change that, not this.
// In Figma only: position
import figma from 'figma';
import { code, from, jsx, parts } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(jsx('ChatThread', {}, [parts(instance, 'children')])),
  imports: [...from('@allxsmith/bestax-ai', 'ChatThread')],
  id: 'AI/ChatThread',
  metadata: { nestable: true },
};
