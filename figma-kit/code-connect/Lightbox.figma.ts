// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=45-113623
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Lightbox.tsx
// component=Lightbox
// From specs/Lightbox.tsx by code-connect.mjs: change that, not this.
// In Figma only: status=loading, status=error
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const zoomable = instance.getBoolean('zoomable');
const status = instance.getEnum('status', {
  loaded: 'loaded',
  zoomed: 'zoomed',
  loading: 'loading',
  error: 'error',
});
const panButtons = instance.getBoolean('panButtons');

export default {
  example: code(
    jsx('Lightbox', {
      open: raw('open'),
      onOpenChange: raw('handleOpenChange'),
      items: raw('items'),
      zoomable: !zoomable && raw('false'),
      panButtons: panButtons && status === 'zoomed',
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Lightbox')],
  id: 'Components/Lightbox',
  metadata: { nestable: true },
};
