// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=42-58766
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Panel.tsx
// component=Panel
// From specs/Panel.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, parts } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx(
      'Panel',
      {
        color: instance.getEnum('color', {
          default: undefined,
          primary: 'primary',
          link: 'link',
          info: 'info',
          success: 'success',
          warning: 'warning',
          danger: 'danger',
          black: 'black',
          dark: 'dark',
          light: 'light',
          white: 'white',
        }),
      },
      [parts(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Panel')],
  id: 'Components/Panel',
  metadata: { nestable: true },
};
