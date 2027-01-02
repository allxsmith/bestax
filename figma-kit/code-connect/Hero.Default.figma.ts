// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=36-76350
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/layout/Hero.tsx
// component=Hero
// From specs/Hero.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;
const hasHead = instance.getBoolean('hasHead');
const hasFoot = instance.getBoolean('hasFoot');

export default {
  example: code(
    jsx(
      'Hero',
      {
        color: instance.getEnum('color', {
          default: undefined,
          primary: 'primary',
          link: 'link',
          info: 'info',
          success: 'success',
          warning: 'warning',
          danger: 'danger',
          white: 'white',
          light: 'light',
          dark: 'dark',
          black: 'black',
        }),
        size: instance.getEnum('size', {
          default: undefined,
          small: 'small',
          medium: 'medium',
          large: 'large',
        }),
      },
      [
        hasHead && jsx('Hero.Head', {}, [slot(instance, 'head')]),
        jsx('Hero.Body', {}, [slot(instance, 'body')]),
        hasFoot && jsx('Hero.Foot', {}, [slot(instance, 'foot')]),
      ]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Hero')],
  id: 'Layout/Hero/Default',
  metadata: { nestable: true },
};
