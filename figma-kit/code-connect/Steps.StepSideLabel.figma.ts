// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=46-114132
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Steps.tsx
// component=Steps.Step
// From specs/Steps.tsx by code-connect.mjs: change that, not this.
// In Figma only: color, labelPosition, state
import figma from 'figma';
import { code, from, glyph, jsx } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const icon = glyph(instance, 'icon');
const hasIcon = instance.getBoolean('hasIcon');
const completedIcon = instance.getString('completedIcon');

export default {
  example: code(
    jsx('Steps.Step', {
      label,
      icon: hasIcon && jsx('Icon', icon),
      completedIcon: completedIcon !== '✓' && completedIcon,
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', hasIcon && 'Icon', 'Steps')],
  id: 'Components/Steps/Step/Side label',
  metadata: { nestable: true },
};
