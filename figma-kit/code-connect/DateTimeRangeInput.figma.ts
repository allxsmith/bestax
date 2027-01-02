// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=59-82244
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/DateTimeRangeInput.tsx
// component=DateTimeRangeInput
// From specs/DateTimeRangeInput.tsx by code-connect.mjs: change that, not this.
// In Figma only: state=hovered, state=focused
import figma from 'figma';
import { code, date, from, glyph, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const start = instance.getString('start');
const state = instance.getEnum('state', {
  default: 'default',
  hovered: 'hovered',
  focused: 'focused',
  disabled: 'disabled',
  loading: 'loading',
  filled: 'filled',
});
const clearable = instance.getBoolean('clearable');
const startValue = instance.getString('startValue');
const endValue = instance.getString('endValue');
const iconLeftGlyph = glyph(instance, 'icon left');
const iconLeft = instance.getBoolean('iconLeft');
const triggerIcon = instance.getBoolean('triggerIcon');
const triggerIconGlyph = glyph(instance, 'trigger icon');

export default {
  example: code(
    jsx('DateTimeRangeInput', {
      placeholder: state !== 'filled' && start,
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
      controlSize: instance.getEnum('size', {
        normal: undefined,
        small: 'small',
        medium: 'medium',
        large: 'large',
      }),
      disabled: state === 'disabled',
      isLoading: state === 'loading',
      clearable,
      defaultValue: state === 'filled' && [date(startValue), date(endValue)],
      iconLeftName: iconLeft
        ? iconLeftGlyph.name !== 'calendar-days' && iconLeftGlyph.name
        : raw("''"),
      triggerIcon: !(triggerIcon || state === 'loading') && raw('false'),
      triggerIconName:
        triggerIcon &&
        state !== 'loading' &&
        triggerIconGlyph.name !== 'chevron-down' &&
        triggerIconGlyph.name,
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'DateTimeRangeInput')],
  id: 'Form/DateTimeRangeInput',
  metadata: { nestable: true },
};
