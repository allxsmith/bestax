// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-125168
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/layout/Splitter.tsx
// component=Splitter
// From specs/Splitter.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;
const stepButtons = instance.getBoolean('stepButtons');
const orientation = instance.getEnum('orientation', {
  horizontal: 'horizontal',
  vertical: 'vertical',
});
const collapsible = instance.getBoolean('collapsible');

export default {
  example: code(
    jsx(
      'Splitter',
      {
        orientation: instance.getEnum('orientation', {
          horizontal: undefined,
          vertical: 'vertical',
        }),
        height: 320,
        stepButtons,
      },
      [
        jsx(
          'Splitter.Pane',
          {
            label: 'Files',
            defaultSize: orientation === 'horizontal' ? 30 : 40,
            collapsible,
          },
          [slot(instance, 'pane1')]
        ),
        jsx('Splitter.Pane', { label: 'Editor' }, [slot(instance, 'pane2')]),
      ]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Splitter')],
  id: 'Layout/Splitter/Open',
  metadata: { nestable: true },
};
