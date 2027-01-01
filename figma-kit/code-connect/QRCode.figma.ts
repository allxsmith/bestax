// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=27-58270
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/QRCode.tsx
// component=QRCode
// From specs/QRCode.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx('QRCode', {
      value: raw('value'),
      label: raw('label'),
      size: instance.getEnum('size', {
        '168': undefined,
        '99': 99,
        '264': 264,
      }),
      errorCorrection: instance.getEnum('errorCorrection', {
        M: undefined,
        L: 'L',
        Q: 'Q',
        H: 'H',
      }),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'QRCode')],
  id: 'Elements/QRCode',
  metadata: { nestable: true },
};
