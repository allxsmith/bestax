// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=27-57480
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Loader.tsx
// component=Loader
// From specs/Loader.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx('Loader', {
      textSize: instance.getEnum('textSize', {
        default: undefined,
        '7': '7',
        '6': '6',
        '5': '5',
        '4': '4',
        '3': '3',
        '2': '2',
        '1': '1',
      }),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Loader')],
  id: 'Elements/Loader',
  metadata: { nestable: true },
};
