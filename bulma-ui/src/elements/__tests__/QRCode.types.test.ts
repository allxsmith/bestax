/**
 * What the compiler says about a QRCode with no name. `__typetests__/qrcode.tsx`
 * proves which calls are errors, and this that the message names `label`: the
 * union puts `QRCodeLabel` last because TypeScript names its last member.
 */
import path from 'path';
import { errorsOf } from '../../__tests__/type-program';

const FIXTURE = path.join(__dirname, 'qrcode-unnamed.fixture.tsx');

const SOURCE = `
import { QRCode } from '../QRCode';

export const unnamed = <QRCode value="https://bestax.io" />;
`;

it('reports label missing on a code with no name', () => {
  const errors = errorsOf(FIXTURE, SOURCE);
  expect(errors.map(error => error.line)).toEqual([3]);
  expect(errors[0].text).toContain("Property 'label' is missing in type");
  expect(errors[0].text).not.toContain("''aria-labelledby'' is missing");
});
