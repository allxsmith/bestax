// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=41-127304
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/layout/AppFrame.tsx
// component=AppFrame
// From specs/AppFrame.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;
const navCollapsed = instance.getBoolean('navCollapsed');
const rail = instance.getBoolean('rail');
const hasAside = instance.getBoolean('hasAside');
const hasFooter = instance.getBoolean('hasFooter');

export default {
  example: code(
    jsx('AppFrame', { navCollapsed }, [
      jsx('AppFrame.Header', {}, [slot(instance, 'header')]),
      jsx('AppFrame.Nav', { rail }, [slot(instance, 'nav')]),
      jsx('AppFrame.Main', {}, [slot(instance, 'main')]),
      hasAside && jsx('AppFrame.Aside', {}, [slot(instance, 'aside')]),
      hasFooter && jsx('AppFrame.Footer', {}, [slot(instance, 'footer')]),
    ])
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'AppFrame')],
  id: 'Layout/AppFrame/Desktop',
  metadata: { nestable: true },
};
