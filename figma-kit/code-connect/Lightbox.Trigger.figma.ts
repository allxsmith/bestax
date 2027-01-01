// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=45-113325
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Lightbox.tsx
// component=Lightbox.Trigger
// From specs/Lightbox.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx('Lightbox.Trigger', { index: 0 }, [slot(instance, 'children')])
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Lightbox')],
  id: 'Components/Lightbox/Trigger',
  metadata: { nestable: true },
};
