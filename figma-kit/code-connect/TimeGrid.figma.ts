// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=21-15156
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/TimeGrid.tsx
// component=TimeGrid
// From specs/TimeGrid.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const disabled = instance.getBoolean('disabled');

export default {
  example: code(
    jsx('TimeGrid', {
      color: instance.getEnum('color', {
        primary: undefined,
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
      columns: 4,
      min: '09:00',
      max: '12:30',
      defaultValue: raw('new Date(2026, 11, 15, 10, 0)'),
      disabled,
      unselectableTimes: raw('unselectableTimes'),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'TimeGrid')],
  id: 'Form/TimeGrid',
  metadata: { nestable: true },
};
