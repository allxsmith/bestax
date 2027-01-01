// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=27-55568
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Stat.tsx
// component=Stat
// From specs/Stat.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, number } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const hasLabel = instance.getBoolean('hasLabel');
const value = instance.getString('value');
const changeUp = instance.getString('change up');
const changeDown = instance.getString('change down');
const changeFlat = instance.getString('change flat');
const hasChange = instance.getBoolean('hasChange');
const description = instance.getString('description');
const hasDescription = instance.getBoolean('hasDescription');

export default {
  example: code(
    jsx('Stat', {
      label: hasLabel && label,
      value,
      change:
        hasChange &&
        instance.getEnum('change', {
          up: number(changeUp),
          down: number(changeDown),
          flat: number(changeFlat),
        }),
      changeColor: instance.getEnum('changeColor', {
        default: undefined,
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
      description: hasDescription && description,
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Stat')],
  id: 'Elements/Stat',
  metadata: { nestable: true },
};
