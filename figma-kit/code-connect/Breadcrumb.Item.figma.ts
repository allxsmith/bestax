// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=21-35808
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Breadcrumb.tsx
// component=Breadcrumb
// From specs/Breadcrumb.tsx by code-connect.mjs: change that, not this.
// In Figma only: separator, size, state=hovered, state=focused
import figma from 'figma';
import { code, from, glyph, jsx } from './jsx';

const instance = figma.selectedInstance;
const state = instance.getEnum('state', {
  default: 'default',
  hovered: 'hovered',
  focused: 'focused',
  active: 'active',
});
const icon = glyph(instance, 'icon');
const hasIcon = instance.getBoolean('hasIcon');
const children = instance.getString('children');

export default {
  example: code(
    jsx('li', { className: state === 'active' && 'is-active' }, [
      jsx('a', { href: '#', 'aria-current': state === 'active' && 'page' }, [
        hasIcon && jsx('Icon', icon),
        hasIcon ? jsx('span', {}, [children]) : children,
      ]),
    ])
  ),
  imports: [...from('@allxsmith/bestax-bulma', hasIcon && 'Icon')],
  id: 'Components/Breadcrumb/Item',
  metadata: { nestable: true },
};
