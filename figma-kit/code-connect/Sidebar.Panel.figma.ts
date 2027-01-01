// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-15003
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Sidebar.tsx
// component=Sidebar
// From specs/Sidebar.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw, slot } from './jsx';

const instance = figma.selectedInstance;
const isFullwidth = instance.getBoolean('isFullwidth');
const title = instance.getString('title');
const hasClose = instance.getBoolean('hasClose');
const hasHeader = instance.getBoolean('hasHeader');
const hasFooter = instance.getBoolean('hasFooter');

export default {
  example: code(
    jsx(
      'Sidebar',
      {
        isOpen: raw('isOpen'),
        onClose: raw('handleClose'),
        position: instance.getEnum('position', {
          left: undefined,
          right: 'right',
        }),
        isFullwidth,
      },
      [
        hasHeader &&
          jsx('Sidebar.Header', {}, [
            jsx('Sidebar.Title', {}, [title]),
            hasClose && jsx('Sidebar.Close'),
          ]),
        jsx('Sidebar.Body', {}, [slot(instance, 'children')]),
        hasFooter && jsx('Sidebar.Footer', {}, [slot(instance, 'footer')]),
      ]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Sidebar')],
  id: 'Components/Sidebar/Panel',
  metadata: { nestable: true },
};
