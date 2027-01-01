// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=21-8778
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/EmptyState.tsx
// component=EmptyState
// From specs/EmptyState.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, glyph, jsx, slot } from './jsx';

const instance = figma.selectedInstance;
const icon = glyph(instance, 'icon');
const hasIcon = instance.getBoolean('hasIcon');
const title = instance.getString('title');
const description = instance.getString('description');
const hasDescription = instance.getBoolean('hasDescription');
const hasActions = instance.getBoolean('hasActions');

export default {
  example: code(
    jsx(
      'EmptyState',
      {
        align: instance.getEnum('align', { center: undefined, left: 'left' }),
        size: instance.getEnum('size', {
          normal: undefined,
          small: 'small',
          medium: 'medium',
          large: 'large',
        }),
        variant: instance.getEnum('variant', {
          light: undefined,
          filled: 'filled',
        }),
        color: instance.getEnum('color', {
          default: undefined,
          primary: 'primary',
          link: 'link',
          info: 'info',
          success: 'success',
          warning: 'warning',
          danger: 'danger',
        }),
        icon: hasIcon && jsx('Icon', icon),
        title,
        description: hasDescription && description,
      },
      [hasActions && jsx('EmptyState.Actions', {}, [slot(instance, 'actions')])]
    )
  ),
  imports: [
    ...from('@allxsmith/bestax-bulma', 'EmptyState', hasIcon && 'Icon'),
  ],
  id: 'Components/EmptyState',
  metadata: { nestable: true },
};
