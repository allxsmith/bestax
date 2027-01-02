// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=21-12160
// source=https://github.com/allxsmith/bestax/blob/main/bestax-ai/src/ai/ThinkingMark.tsx
// component=ThinkingMark
// From specs/ThinkingMark.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx(
      'ThinkingMark',
      {
        size: instance.getEnum('size', {
          normal: undefined,
          small: 'small',
          medium: 'medium',
          large: 'large',
        }),
      },
      [slot(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-ai', 'ThinkingMark')],
  id: 'AI/ThinkingMark',
  metadata: { nestable: true },
};
