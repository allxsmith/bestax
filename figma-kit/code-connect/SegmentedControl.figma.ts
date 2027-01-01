// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-19918
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/SegmentedControl.tsx
// component=SegmentedControl
// From specs/SegmentedControl.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, parts, raw } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx(
      'SegmentedControl',
      {
        color: instance.getEnum('color', {
          link: undefined,
          primary: 'primary',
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
        value: raw('value'),
        onChange: raw('handleChange'),
      },
      [parts(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'SegmentedControl')],
  id: 'Components/SegmentedControl',
  metadata: { nestable: true },
};
