// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=41-127538
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/layout/AppFrame.tsx
// component=AppFrame.Nav
// From specs/AppFrame.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const stepButtons = instance.getBoolean('stepButtons');

export default {
  example: code(jsx('AppFrame.Nav', { resizable: true, stepButtons })),
  imports: [...from('@allxsmith/bestax-bulma', 'AppFrame')],
  id: 'Layout/AppFrame/ResizeHandle',
  metadata: { nestable: true },
};
