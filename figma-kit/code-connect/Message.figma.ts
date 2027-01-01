// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=28-77399
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Message.tsx
// component=Message
// From specs/Message.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw, slot } from './jsx';

const instance = figma.selectedInstance;
const title = instance.getString('title');
const hasTitle = instance.getBoolean('hasTitle');
const closeButton = instance.getBoolean('closeButton');

export default {
  example: code(
    jsx(
      'Message',
      {
        color: instance.getEnum('color', {
          default: undefined,
          primary: 'primary',
          link: 'link',
          info: 'info',
          success: 'success',
          warning: 'warning',
          danger: 'danger',
        }),
        size: instance.getEnum('size', {
          normal: undefined,
          small: 'small',
          medium: 'medium',
          large: 'large',
        }),
        title: hasTitle && title,
        onClose: closeButton && hasTitle && raw('handleClose'),
      },
      [slot(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Message')],
  id: 'Components/Message',
  metadata: { nestable: true },
};
