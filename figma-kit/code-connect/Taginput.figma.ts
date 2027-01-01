// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=46-79892
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Taginput.tsx
// component=Taginput
// From specs/Taginput.tsx by code-connect.mjs: change that, not this.
// In Figma only: state=hovered, state=focused
import figma from 'figma';
import { code, from, glyph, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const state = instance.getEnum('state', {
  default: 'default',
  hovered: 'hovered',
  focused: 'focused',
  disabled: 'disabled',
  loading: 'loading',
  filled: 'filled',
});
const placeholder = instance.getString('placeholder');
const iconName = glyph(instance, 'icon name');
const icon = instance.getBoolean('icon');

export default {
  example: code(
    jsx('Taginput', {
      value: state === 'filled' && raw('value'),
      onChange: state === 'filled' && raw('handleChange'),
      placeholder: state !== 'filled' && placeholder,
      icon: icon && iconName.name,
      size: instance.getEnum('size', {
        normal: undefined,
        small: 'small',
        medium: 'medium',
        large: 'large',
      }),
      disabled: state === 'disabled',
      loading: state === 'loading',
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Taginput')],
  id: 'Form/Taginput',
  metadata: { nestable: true },
};
