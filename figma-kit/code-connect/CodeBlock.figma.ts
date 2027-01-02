// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=28-40380
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/CodeBlock.tsx
// component=CodeBlock
// From specs/CodeBlock.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const language = instance.getString('language');
const title = instance.getString('title');
const hasTitle = instance.getBoolean('hasTitle');
const hasHeader = instance.getBoolean('hasHeader');
const showLanguage = instance.getBoolean('showLanguage');
const showWrapToggle = instance.getBoolean('showWrapToggle');
const showCopyButton = instance.getBoolean('showCopyButton');
const showLineNumbers = instance.getBoolean('showLineNumbers');
const isStreaming = instance.getBoolean('isStreaming');
const hasActions = instance.getBoolean('hasActions');

export default {
  example: code(
    jsx('CodeBlock', {
      language,
      title: hasHeader && hasTitle && title,
      showLanguage: !(hasHeader && showLanguage) && raw('false'),
      highlighter: raw('highlighter'),
      showWrapToggle: hasHeader && showWrapToggle,
      showCopyButton: !(hasHeader && showCopyButton) && raw('false'),
      code: raw('code'),
      size: instance.getEnum('size', {
        normal: undefined,
        small: 'small',
        medium: 'medium',
        large: 'large',
      }),
      showLineNumbers,
      isStreaming,
      actions: hasHeader && hasActions && raw('actions'),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'CodeBlock')],
  id: 'Components/CodeBlock',
  metadata: { nestable: true },
};
