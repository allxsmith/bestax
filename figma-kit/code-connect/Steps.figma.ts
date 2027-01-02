// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=49-82110
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Steps.tsx
// component=Steps
// From specs/Steps.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, parts, raw } from './jsx';

const instance = figma.selectedInstance;
const vertical = instance.getBoolean('vertical');
const hasNavigation = instance.getBoolean('hasNavigation');
const prevLabel = instance.getString('prevLabel');
const nextLabel = instance.getString('nextLabel');

export default {
  example: code(
    jsx(
      'Steps',
      {
        value: raw('value'),
        color: instance.getEnum('color', {
          default: undefined,
          primary: 'primary',
          link: 'link',
          info: 'info',
          success: 'success',
          warning: 'warning',
          danger: 'danger',
        }),
        size: instance.getEnum('size', {
          normal: undefined,
          small: 'small',
          medium: 'medium',
          large: 'large',
        }),
        vertical,
        labelPosition: vertical && 'right',
        hasNavigation,
        prevLabel: hasNavigation && prevLabel !== 'Previous' && prevLabel,
        nextLabel: hasNavigation && nextLabel !== 'Next' && nextLabel,
      },
      [parts(instance, 'items')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Steps')],
  id: 'Components/Steps',
  metadata: { nestable: true },
};
