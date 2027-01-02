// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=28-41589
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/CodeBlock.tsx
// component=CodeBlock
// From specs/CodeBlock.tsx by code-connect.mjs: change that, not this.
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
const open = instance.getBoolean('open');
const showLineNumbers = instance.getBoolean('showLineNumbers');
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
      isCollapsible: true,
      maxHeight: instance.getEnum('size', {
        normal: 148,
        small: 111,
        medium: 184,
        large: 221,
      }),
      defaultOpen: open,
      size: instance.getEnum('size', {
        normal: undefined,
        small: 'small',
        medium: 'medium',
        large: 'large',
      }),
      showLineNumbers,
      actions: hasHeader && hasActions && raw('actions'),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'CodeBlock')],
  id: 'Components/CodeBlock/Collapsible',
  metadata: { nestable: true },
};
