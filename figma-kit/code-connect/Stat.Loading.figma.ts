// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=27-55589
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Stat.tsx
// component=Stat
// From specs/Stat.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const hasLabel = instance.getBoolean('hasLabel');
const description = instance.getString('description');
const hasDescription = instance.getBoolean('hasDescription');

export default {
  example: code(
    jsx('Stat', {
      label: hasLabel && label,
      loading: true,
      size: instance.getEnum('size', {
        default: undefined,
        small: 'small',
        medium: 'medium',
        large: 'large',
      }),
      description: hasDescription && description,
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Stat')],
  id: 'Elements/Stat/Loading',
  metadata: { nestable: true },
};
