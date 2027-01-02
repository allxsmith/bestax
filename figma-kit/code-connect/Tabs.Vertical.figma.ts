// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=21-57546
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Tabs.tsx
// component=Tabs
// From specs/Tabs.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, isOneOf, jsx, parts } from './jsx';

const instance = figma.selectedInstance;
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
        vertical: true,
        side: instance.getEnum('side', { left: 'left', right: 'right' }),
        boxed: style === 'boxed',
        toggle: !isOneOf(style, 'default', 'boxed'),
        rounded: style === 'rounded',
      },
      [jsx('Tabs.List', {}, [parts(instance, 'children')])]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Tabs')],
  id: 'Components/Tabs/Vertical',
  metadata: { nestable: true },
};
