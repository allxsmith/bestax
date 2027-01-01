// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=28-75434
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Navbar.tsx
// component=Navbar
// From specs/Navbar.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;
const isSpaced = instance.getBoolean('isSpaced');
const hasShadow = instance.getBoolean('hasShadow');

export default {
  example: code(
    jsx(
      'Navbar',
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
        isSpaced,
        hasShadow,
      },
      [
        jsx('Navbar.Brand', {}, [slot(instance, 'brand')]),
        jsx('Navbar.Menu', {}, [
          jsx('Navbar.Start', {}, [slot(instance, 'start')]),
          jsx('Navbar.End', {}, [slot(instance, 'end')]),
        ]),
      ]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Navbar')],
  id: 'Components/Navbar',
  metadata: { nestable: true },
};
