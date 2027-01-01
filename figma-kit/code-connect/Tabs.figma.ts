// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=13-1039
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Tabs.tsx
// component=Tabs
// From specs/Tabs.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, isOneOf, jsx, parts } from './jsx';

const instance = figma.selectedInstance;
const align = instance.getEnum('align', {
  left: 'left',
  centered: 'centered',
  right: 'right',
  fullwidth: 'fullwidth',
});
const style = instance.getEnum('style', {
  default: 'default',
  boxed: 'boxed',
  toggle: 'toggle',
  rounded: 'rounded',
});

export default {
  example: code(
    jsx(
      'Tabs',
      {
        size: instance.getEnum('size', {
          normal: undefined,
          small: 'small',
          medium: 'medium',
          large: 'large',
        }),
        align: instance.getEnum('align', {
          left: undefined,
          centered: 'centered',
          right: 'right',
          fullwidth: undefined,
        }),
        isFullwidth: align === 'fullwidth',
        boxed: style === 'boxed',
        toggle: !isOneOf(style, 'default', 'boxed'),
        rounded: style === 'rounded',
      },
      [jsx('Tabs.List', {}, [parts(instance, 'children')])]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Tabs')],
  id: 'Components/Tabs',
  metadata: { nestable: true },
};
