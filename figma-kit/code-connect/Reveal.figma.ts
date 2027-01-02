// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=46-110231
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Reveal.tsx
// component=Reveal
// From specs/Reveal.tsx by code-connect.mjs: change that, not this.
// In Figma only: revealed
import figma from 'figma';
import { code, from, jsx, parts } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx(
      'Reveal',
      {
        animation: instance.getEnum('animation', {
          'fade-up': undefined,
          fade: 'fade',
          'fade-down': 'fade-down',
          'slide-left': 'slide-left',
          'slide-right': 'slide-right',
          zoom: 'zoom',
          flip: 'flip',
        }),
      },
      [parts(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Reveal')],
  id: 'Components/Reveal',
  metadata: { nestable: true },
};
