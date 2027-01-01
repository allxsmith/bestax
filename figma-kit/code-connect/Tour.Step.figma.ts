// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-112512
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Tour.tsx
// component=Tour.Step
// From specs/Tour.tsx by code-connect.mjs: change that, not this.
// In Figma only: step
import figma from 'figma';
import { code, from, jsx, raw, slot } from './jsx';

const instance = figma.selectedInstance;
const title = instance.getString('title');
const hasCover = instance.getBoolean('hasCover');
const children = instance.getString('children');

export default {
  example: code(
    jsx(
      'Tour.Step',
      {
        target: raw('target'),
        title,
        cover: hasCover && slot(instance, 'cover'),
      },
      [children]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Tour')],
  id: 'Components/Tour/Step',
  metadata: { nestable: true },
};
