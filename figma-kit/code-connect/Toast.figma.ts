// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=46-89105
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Toast.tsx
// component=Toast
// From specs/Toast.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const rounded = instance.getBoolean('rounded');
const hasAction = instance.getBoolean('hasAction');
const message = instance.getString('message');
const cancelText = instance.getString('cancelText');
const hasCancel = instance.getBoolean('hasCancel');
const actionText = instance.getString('actionText');
const closable = instance.getBoolean('closable');

export default {
  example: code(
    jsx('Toast', {
      type: instance.getEnum('type', {
        default: undefined,
        primary: 'primary',
        link: 'link',
        info: 'info',
        success: 'success',
        warning: 'warning',
        danger: 'danger',
      }),
      rounded,
      actionType:
        hasAction &&
        instance.getEnum('actionType', {
          default: undefined,
          primary: 'primary',
          link: 'link',
          info: 'info',
          success: 'success',
          warning: 'warning',
          danger: 'danger',
        }),
      message,
      cancelText: hasCancel && cancelText,
      actionText: hasAction && actionText,
      closable,
      onAction: hasAction && raw('handleAction'),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Toast')],
  id: 'Components/Toast',
  metadata: { nestable: true },
};
