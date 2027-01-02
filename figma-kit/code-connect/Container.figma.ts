// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=23-14784
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/layout/Container.tsx
// component=Container
// From specs/Container.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;
const fluid = instance.getBoolean('fluid');
const breakpoint = instance.getEnum('breakpoint', {
  default: 'default',
  widescreen: 'widescreen',
  desktop: 'desktop',
  tablet: 'tablet',
});

export default {
  example: code(
    jsx(
      'Container',
      {
        fluid,
        breakpoint: instance.getEnum('breakpoint', {
          default: undefined,
          widescreen: 'widescreen',
          desktop: 'desktop',
          tablet: 'tablet',
        }),
        isMax: breakpoint !== 'default',
      },
      [slot(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Container')],
  id: 'Layout/Container',
  metadata: { nestable: true },
};
