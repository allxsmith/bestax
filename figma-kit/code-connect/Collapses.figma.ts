// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=36-19681
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Collapses.tsx
// component=Collapses
// From specs/Collapses.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, parts } from './jsx';

const instance = figma.selectedInstance;
const seamless = instance.getBoolean('seamless');

export default {
  example: code(
    jsx('Collapses', { seamless, defaultValue: 0 }, [
      parts(instance, 'children'),
    ])
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Collapses')],
  id: 'Components/Collapses',
  metadata: { nestable: true },
};
