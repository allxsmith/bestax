// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-19509
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/SegmentedControl.tsx
// component=SegmentedControl.Segment
// From specs/SegmentedControl.tsx by code-connect.mjs: change that, not this.
// In Figma only: color, size
import figma from 'figma';
import { code, from, glyph, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const state = instance.getEnum('state', {
  default: 'default',
  hovered: 'hovered',
  focused: 'focused',
  disabled: 'disabled',
});
const position = instance.getEnum('position', {
  first: 'first',
  middle: 'middle',
  last: 'last',
});
const icon = glyph(instance, 'icon');
const hasIcon = instance.getBoolean('hasIcon');
const children = instance.getString('children');
const hasLabel = instance.getBoolean('hasLabel');

export default {
  example: code(
    jsx(
      'SegmentedControl.Segment',
      {
        value: raw('value'),
        isHovered: position === 'first' && state === 'hovered',
        isFocused: position === 'first' && state === 'focused',
        isDisabled: position === 'first' && state === 'disabled',
      },
      [
        hasIcon && jsx('Icon', icon),
        hasLabel && (hasIcon ? jsx('span', {}, [children]) : children),
      ]
    )
  ),
  imports: [
    ...from('@allxsmith/bestax-bulma', hasIcon && 'Icon', 'SegmentedControl'),
  ],
  id: 'Components/SegmentedControl/Segment',
  metadata: { nestable: true },
};
