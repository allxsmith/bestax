// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=42-21715
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Dialog.tsx
// component=Dialog
// From specs/Dialog.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const showCancel = instance.getBoolean('showCancel');
const title = instance.getString('title');
const hasTitle = instance.getBoolean('hasTitle');
const message = instance.getString('message');
const confirmText = instance.getString('confirmText');
const cancelText = instance.getString('cancelText');

export default {
  example: code(
    jsx('Dialog', {
      isOpen: raw('isOpen'),
      type: instance.getEnum('type', {
        default: undefined,
        success: 'success',
        danger: 'danger',
        warning: 'warning',
        info: 'info',
      }),
      showCancel: !showCancel && raw('false'),
      title: hasTitle && title,
      message,
      confirmText: confirmText !== 'OK' && confirmText,
      cancelText: showCancel && cancelText !== 'Cancel' && cancelText,
      onConfirm: raw('handleConfirm'),
      onCancel: raw('handleCancel'),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Dialog')],
  id: 'Components/Dialog',
  metadata: { nestable: true },
};
