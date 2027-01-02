// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=36-105701
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Carousel.tsx
// component=Carousel
// From specs/Carousel.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, parts, raw } from './jsx';

const instance = figma.selectedInstance;
const indicator = instance.getBoolean('indicator');
const nextArrow = instance.getBoolean('next arrow');
const previousArrow = instance.getBoolean('previous arrow');
const indicatorInside = instance.getBoolean('indicatorInside');
const overlayControls = instance.getBoolean('overlayControls');

export default {
  example: code(
    jsx(
      'Carousel',
      {
        indicator: !indicator && raw('false'),
        arrow: !(previousArrow || nextArrow) && raw('false'),
        indicatorStyle: instance.getEnum('indicatorStyle', {
          dots: undefined,
          circles: 'circles',
          lines: 'lines',
          bars: 'bars',
        }),
        indicatorInside,
        indicatorPosition: instance.getEnum('indicatorPosition', {
          bottom: undefined,
          top: 'top',
        }),
        overlayControls: indicatorInside
          ? !overlayControls && raw('false')
          : overlayControls,
      },
      [parts(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Carousel')],
  id: 'Components/Carousel',
  metadata: { nestable: true },
};
