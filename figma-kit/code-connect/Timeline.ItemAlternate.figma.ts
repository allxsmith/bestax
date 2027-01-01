// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=41-117532
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Timeline.tsx
// component=Timeline.Item
// From specs/Timeline.tsx by code-connect.mjs: change that, not this.
// In Figma only: side, marker=dot beside icons, status=completed, status=active, status=upcoming
import figma from 'figma';
import { code, from, glyph, jsx, short } from './jsx';

const instance = figma.selectedInstance;
const title = instance.getString('title');
const time = instance.getString('time');
const hasTime = instance.getBoolean('hasTime');
const icon = glyph(instance, 'icon');
const status = instance.getEnum('status', {
  record: 'record',
  completed: 'completed',
  active: 'active',
  upcoming: 'upcoming',
  pending: 'pending',
});
const marker = instance.getEnum('marker', {
  dot: 'dot',
  icon: 'icon',
  'dot beside icons': 'dot beside icons',
});
const children = instance.getString('children');
const hasChildren = instance.getBoolean('hasChildren');

export default {
  example: code(
    jsx(
      'Timeline.Item',
      {
        title,
        time: hasTime && time,
        icon: marker === 'icon' && status !== 'pending' && short(icon),
        color: instance.getEnum('color', {
          default: undefined,
          primary: 'primary',
          link: 'link',
          info: 'info',
          success: 'success',
          warning: 'warning',
          danger: 'danger',
        }),
      },
      [hasChildren && jsx('Paragraph', {}, [children])]
    )
  ),
  imports: [
    ...from(
      '@allxsmith/bestax-bulma',
      hasChildren && 'Paragraph',
      marker === 'icon' && status !== 'pending' && icon.variant && 'Icon',
      'Timeline'
    ),
  ],
  id: 'Components/Timeline/Item/Alternate',
  metadata: { nestable: true },
};
