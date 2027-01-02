// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=23-42128
// source=https://github.com/allxsmith/bestax/blob/main/bestax-ai/src/ai/Markdown.tsx
// component=Markdown
// From specs/Markdown.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx('Markdown', {
      content: raw('content'),
      size: instance.getEnum('size', {
        normal: undefined,
        small: 'small',
        medium: 'medium',
        large: 'large',
      }),
    })
  ),
  imports: [...from('@allxsmith/bestax-ai', 'Markdown')],
  id: 'AI/Markdown',
  metadata: { nestable: true },
};
