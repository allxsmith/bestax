// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=46-117409
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Steps.tsx
// component=Steps.Step
// From specs/Steps.tsx by code-connect.mjs: change that, not this.
// In Figma only: color, size, labelPosition, state
import figma from 'figma';
import { code, from, glyph, jsx } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const hasLabel = instance.getBoolean('hasLabel');
const iconName = glyph(instance, 'icon name');
const icon = instance.getBoolean('icon');
const completedIcon = instance.getString('completedIcon');

export default {
  example: code(
    jsx('Steps.Step', {
      label: hasLabel && label,
      icon: icon && jsx('Icon', iconName),
      completedIcon: completedIcon !== '✓' && completedIcon,
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', icon && 'Icon', 'Steps')],
  id: 'Components/Steps/Step/Vertical',
  metadata: { nestable: true },
};
