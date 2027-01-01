// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=41-113529
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/TableOfContents.tsx
// component=TableOfContents
// From specs/TableOfContents.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const labelsTitle = instance.getString('labels.title');

export default {
  example: code(
    jsx('TableOfContents', {
      items: raw('items'),
      labels: { title: labelsTitle !== 'On this page' && labelsTitle },
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'TableOfContents')],
  id: 'Components/TableOfContents',
  metadata: { nestable: true },
};
