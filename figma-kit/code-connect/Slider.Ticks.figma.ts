// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=28-34910
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/form/Slider.tsx
// component=Slider
// From specs/Slider.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const showOutput = instance.getBoolean('showOutput');
const mark1 = instance.getString('mark 1');
const mark2 = instance.getString('mark 2');
const mark3 = instance.getString('mark 3');
const mark4 = instance.getString('mark 4');
const mark5 = instance.getString('mark 5');

export default {
  example: code(
    jsx('Slider', {
      color: instance.getEnum('color', {
        default: undefined,
        primary: 'primary',
        link: 'link',
        info: 'info',
        success: 'success',
        warning: 'warning',
        danger: 'danger',
      }),
      defaultValue: instance.getEnum('value', {
        '50': 50,
        '0': 0,
        '25': 25,
        '75': 75,
        '100': 100,
      }),
      showOutput,
      marks: [
        { value: 0, label: mark1 },
        { value: 25, label: mark2 },
        { value: 50, label: mark3 },
        { value: 75, label: mark4 },
        { value: 100, label: mark5 },
      ],
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Slider')],
  id: 'Form/Slider/Ticks',
  metadata: { nestable: true },
};
