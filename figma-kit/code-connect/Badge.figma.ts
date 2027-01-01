// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-119964
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Badge.tsx
// component=Badge
// From specs/Badge.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, number } from './jsx';

const instance = figma.selectedInstance;
const dot = instance.getBoolean('dot');
const content = instance.getString('content');

export default {
  example: code(
    jsx('Badge', {
      color: instance.getEnum('color', {
        danger: undefined,
        primary: 'primary',
        link: 'link',
        info: 'info',
        success: 'success',
        warning: 'warning',
        black: 'black',
        dark: 'dark',
        light: 'light',
        white: 'white',
      }),
      dot,
      content: !dot && number(content),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Badge')],
  id: 'Components/Badge',
  metadata: { nestable: true },
};
