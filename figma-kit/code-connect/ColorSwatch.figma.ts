// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=27-58052
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/ColorSwatch.tsx
// component=ColorSwatch
// From specs/ColorSwatch.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, glyph, jsx } from './jsx';

const instance = figma.selectedInstance;
const isRounded = instance.getBoolean('isRounded');
const size = instance.getEnum('size', {
  default: 'default',
  small: 'small',
  medium: 'medium',
  large: 'large',
});
const icon = glyph(instance, 'icon');
const children = instance.getBoolean('children');

export default {
  example: code(
    jsx(
      'ColorSwatch',
      {
        color: instance.getEnum('color', {
          primary: 'var(--bulma-primary)',
          link: 'var(--bulma-link)',
          info: 'var(--bulma-info)',
          success: 'var(--bulma-success)',
          warning: 'var(--bulma-warning)',
          danger: 'var(--bulma-danger)',
        }),
        label: instance.getEnum('color', {
          primary: 'primary',
          link: 'link',
          info: 'info',
          success: 'success',
          warning: 'warning',
          danger: 'danger',
        }),
        size: instance.getEnum('size', {
          default: undefined,
          small: 'small',
          medium: 'medium',
          large: 'large',
        }),
        isRounded,
      },
      [children && jsx('Icon', { ...icon, size: size !== 'large' && 'small' })]
    )
  ),
  imports: [
    ...from('@allxsmith/bestax-bulma', 'ColorSwatch', children && 'Icon'),
  ],
  id: 'Elements/ColorSwatch',
  metadata: { nestable: true },
};
