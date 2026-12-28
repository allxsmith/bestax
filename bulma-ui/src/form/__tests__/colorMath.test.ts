import * as fc from 'fast-check';
import {
  formatColor,
  hslaToHsva,
  hsvaToHsla,
  hsvaToRgba,
  luminance,
  namesHue,
  parseColor,
  prefersDarkInk,
  rgbaToHsva,
  sameColor,
  type Hsva,
} from '../_colorInternals/colorMath';

/** A color read and written back in a format, alpha written too. */
const roundTrip = (
  text: string,
  format: 'hsl' | 'hex' | 'rgb',
  alpha = false
) => formatColor(parseColor(text) as Hsva, format, alpha);

describe('colorMath', () => {
  describe('parseColor', () => {
    it('reads hex in each length, with or without #', () => {
      expect(roundTrip('#00d1b2', 'hex')).toBe('#00d1b2');
      expect(roundTrip('00D1B2', 'hex')).toBe('#00d1b2');
      expect(roundTrip('#fff', 'hex')).toBe('#ffffff');
      expect(roundTrip('#f008', 'hex', true)).toBe('#ff000088');
      expect(roundTrip('#00d1b280', 'rgb', true)).toBe(
        'rgba(0, 209, 178, 0.5)'
      );
    });

    it('turns down hex of a wrong length or with other letters', () => {
      for (const bad of ['#12', '#12345', '#1234567', '#ggg', 'abcde', '#']) {
        expect(parseColor(bad)).toBeNull();
      }
    });

    it('reads rgb() and rgba() with commas or spaces', () => {
      expect(roundTrip('rgb(0, 209, 178)', 'hex')).toBe('#00d1b2');
      expect(roundTrip('rgba(0,209,178,0.5)', 'rgb', true)).toBe(
        'rgba(0, 209, 178, 0.5)'
      );
      expect(roundTrip('rgb(0 209 178 / 50%)', 'rgb', true)).toBe(
        'rgba(0, 209, 178, 0.5)'
      );
      expect(roundTrip('rgb(0 209 178)', 'hex')).toBe('#00d1b2');
      expect(roundTrip('rgb(100%, 0%, 50%)', 'rgb')).toBe('rgb(255, 0, 128)');
    });

    it('clamps channels and alpha outside their range', () => {
      expect(roundTrip('rgb(300, -5, 0)', 'rgb')).toBe('rgb(255, 0, 0)');
      expect(roundTrip('rgba(0, 0, 0, 2)', 'rgb', true)).toBe(
        'rgba(0, 0, 0, 1)'
      );
      expect(roundTrip('hsl(0, 150%, 50%)', 'hsl')).toBe('hsl(0, 100%, 50%)');
    });

    it('reads hsl() and hsla() with angles, commas or spaces', () => {
      expect(roundTrip('hsl(171, 100%, 41%)', 'hsl')).toBe(
        'hsl(171, 100%, 41%)'
      );
      expect(roundTrip('hsla(171deg, 100%, 41%, 1)', 'hsl', true)).toBe(
        'hsla(171, 100%, 41%, 1)'
      );
      expect(roundTrip('hsl(171 100% 41% / 0.25)', 'hsl', true)).toBe(
        'hsla(171, 100%, 41%, 0.25)'
      );
      expect(roundTrip('hsl(0.5turn 100 50)', 'hsl')).toBe(
        'hsl(180, 100%, 50%)'
      );
      expect(roundTrip('hsl(200grad, 100%, 50%)', 'hsl')).toBe(
        'hsl(180, 100%, 50%)'
      );
      expect(roundTrip(`hsl(${Math.PI}rad, 100%, 50%)`, 'hsl')).toBe(
        'hsl(180, 100%, 50%)'
      );
      expect(roundTrip('hsl(-90, 100%, 50%)', 'hsl')).toBe(
        'hsl(270, 100%, 50%)'
      );
      expect(roundTrip('hsl(1e2, 100%, 50%)', 'hsl')).toBe(
        'hsl(100, 100%, 50%)'
      );
    });

    it('keeps the hue of an HSL gray', () => {
      expect(parseColor('hsl(171, 0%, 50%)')?.h).toBe(171);
    });

    it('reads the named colors and transparent, in any case', () => {
      expect(roundTrip('RebeccaPurple', 'hex')).toBe('#663399');
      expect(roundTrip(' tomato ', 'rgb')).toBe('rgb(255, 99, 71)');
      expect(parseColor('transparent')).toEqual({ h: 0, s: 0, v: 0, a: 0 });
    });

    it('turns down what only a browser can resolve, and malformed functions', () => {
      for (const bad of [
        '',
        null,
        undefined,
        'notacolor',
        'oklch(60% 0.15 250)',
        'var(--bulma-primary)',
        'rgb(1, 2)',
        'rgb(1, 2, 3, 4, 5)',
        'rgb(1, , 3)',
        'rgb(1 2 3 4)',
        'rgb(1 2 / 3)',
        'rgb(1 2 3 / 4 / 5)',
        'rgb(1 2 3 / )',
        'rgb(1 2 3 / 4 5)',
        'rgb(a, b, c)',
        'hsl(x, 50%, 50%)',
        'hsl(10, y, 50%)',
        'rgba(0, 0, 0, z)',
        'cmyk(0, 0, 0, 0)',
      ]) {
        expect(parseColor(bad)).toBeNull();
      }
    });
  });

  describe('formatColor', () => {
    const teal: Hsva = { h: 171, s: 100, v: 82, a: 0.5 };

    it('writes each format, with and without alpha', () => {
      expect(formatColor(teal, 'hsl', false)).toBe('hsl(171, 100%, 41%)');
      expect(formatColor(teal, 'hsl', true)).toBe('hsla(171, 100%, 41%, 0.5)');
      expect(formatColor(teal, 'hex', false)).toBe('#00d1b2');
      expect(formatColor(teal, 'hex', true)).toBe('#00d1b280');
      expect(formatColor(teal, 'rgb', false)).toBe('rgb(0, 209, 178)');
      expect(formatColor(teal, 'rgb', true)).toBe('rgba(0, 209, 178, 0.5)');
    });

    it('writes a hue of 360 as 0 and alpha to two places', () => {
      expect(
        formatColor({ h: 360, s: 100, v: 100, a: 0.123 }, 'hsl', true)
      ).toBe('hsla(0, 100%, 50%, 0.12)');
    });

    it('writes black and white with no saturation', () => {
      expect(formatColor({ h: 40, s: 30, v: 0, a: 1 }, 'hsl', false)).toBe(
        'hsl(40, 0%, 0%)'
      );
      expect(formatColor({ h: 40, s: 0, v: 100, a: 1 }, 'hsl', false)).toBe(
        'hsl(40, 0%, 100%)'
      );
    });
  });

  describe('conversions', () => {
    it('goes RGB to HSV and back, through each hue sector', () => {
      for (const rgba of [
        { r: 255, g: 0, b: 0, a: 1 },
        { r: 0, g: 255, b: 0, a: 1 },
        { r: 0, g: 0, b: 255, a: 1 },
        { r: 255, g: 0, b: 255, a: 1 },
        { r: 128, g: 128, b: 128, a: 1 },
        { r: 0, g: 0, b: 0, a: 1 },
      ]) {
        const back = hsvaToRgba(rgbaToHsva(rgba));
        expect(back.r).toBeCloseTo(rgba.r);
        expect(back.g).toBeCloseTo(rgba.g);
        expect(back.b).toBeCloseTo(rgba.b);
      }
    });

    it('goes HSL to HSV and back', () => {
      const hsva = hslaToHsva(202, 67, 36, 1);
      const hsla = hsvaToHsla(hsva);
      expect(hsla.h).toBe(202);
      expect(hsla.s).toBeCloseTo(67);
      expect(hsla.l).toBeCloseTo(36);
      expect(hslaToHsva(0, 50, 0, 1)).toEqual({ h: 0, s: 0, v: 0, a: 1 });
    });
  });

  describe('namesHue', () => {
    it('is true for hsl() and hsla() text only', () => {
      expect(namesHue('hsl(200, 0%, 50%)')).toBe(true);
      expect(namesHue('  HSLA(200deg 0% 50% / 1)')).toBe(true);
      for (const text of ['#808080', 'gray', 'rgb(128, 128, 128)', '']) {
        expect(namesHue(text)).toBe(false);
      }
    });
  });

  describe('comparing and contrast', () => {
    it('calls colors the same once written as 8-bit RGB', () => {
      const one = parseColor('#1e6b99') as Hsva;
      expect(sameColor(one, { ...one, s: one.s + 0.01 })).toBe(true);
      expect(sameColor(one, parseColor('#1e6b9a') as Hsva)).toBe(false);
    });

    it('measures luminance and picks the ink that reads better', () => {
      expect(luminance(parseColor('white') as Hsva)).toBeCloseTo(1);
      expect(luminance(parseColor('black') as Hsva)).toBe(0);
      expect(luminance(parseColor('#010101') as Hsva)).toBeGreaterThan(0);
      expect(prefersDarkInk(parseColor('#ffdd57') as Hsva)).toBe(true);
      expect(prefersDarkInk(parseColor('#1e6b99') as Hsva)).toBe(false);
    });
  });

  // The cases above pin chosen colors. These state the same promises over
  // generated ones: any color the picker can hold, any text a caller can
  // pass. A failure prints the shrunk input and the seed to replay it.
  describe('properties', () => {
    const RUNS = { numRuns: 500 };

    /** Any color the picker can hold. */
    const anyColor: fc.Arbitrary<Hsva> = fc.record({
      h: fc.double({ min: 0, max: 360, noNaN: true }),
      s: fc.double({ min: 0, max: 100, noNaN: true }),
      v: fc.double({ min: 0, max: 100, noNaN: true }),
      a: fc.double({ min: 0, max: 1, noNaN: true }),
    });

    /** Text made of the pieces of CSS color syntax, in any order. */
    const colorish = fc.string({
      unit: fc.oneof(
        fc.constantFrom(
          '#',
          'rgb(',
          'rgba(',
          'hsl(',
          'HSLA(',
          ')',
          ',',
          '/',
          ' ',
          '%',
          '.',
          '-',
          'e',
          'deg',
          'turn',
          '0',
          '5',
          '255',
          '360',
          '1e999',
          'ff',
          'transparent',
          'tomato',
          'var(--x)'
        ),
        fc.string({ unit: 'binary', minLength: 1, maxLength: 1 })
      ),
      maxLength: 16,
    });

    /** A color function's text, in the comma syntax or the space one. */
    const writeFunction = ([name, args, commas]: [
      string,
      string[],
      boolean,
    ]) =>
      commas
        ? `${name}(${args.join(', ')})`
        : `${name}(${args.slice(0, 3).join(' ')}${args[3] === undefined ? '' : ` / ${args[3]}`})`;

    /** A function's parts: its name, three or four arguments, a syntax. */
    const functionParts = fc.tuple(
      fc.constantFrom('rgb', 'rgba', 'hsl', 'hsla'),
      fc.array(
        fc
          .tuple(
            fc.oneof(
              fc.double({ noNaN: true }).map(String),
              fc.integer({ min: -400, max: 400 }).map(String),
              fc.constantFrom('1e999', '-1e999', '.5', '5.', '-0')
            ),
            fc.constantFrom('', '%', 'deg', 'turn')
          )
          .map(([number, unit]) => number + unit),
        { minLength: 3, maxLength: 4 }
      ),
      fc.boolean()
    );

    /** Well-formed color functions with any number in each argument. */
    const colorFunction = functionParts.map(writeFunction);

    it('reads any text without throwing, and every color it reads is in range', async () => {
      await fc.assert(
        fc.property(fc.oneof(colorish, colorFunction), text => {
          const color = parseColor(text);
          if (color === null) return;
          const { h, s, v, a } = color;
          expect([h, s, v, a].every(Number.isFinite)).toBe(true);
          expect(h >= 0 && h < 360).toBe(true);
          expect(s >= 0 && s <= 100).toBe(true);
          expect(v >= 0 && v <= 100).toBe(true);
          expect(a >= 0 && a <= 1).toBe(true);
        }),
        RUNS
      );
    });

    it('reads hex and rgb text at the precision it writes back unchanged', async () => {
      // 8-bit channels, and alpha in hundredths, as formatColor writes them.
      const byte = fc.integer({ min: 0, max: 255 });
      const hundredths = fc.integer({ min: 0, max: 100 }).map(n => n / 100);
      await fc.assert(
        fc.property(
          fc.array(byte, { minLength: 4, maxLength: 4 }),
          hundredths,
          ([r, g, b, a], alpha) => {
            const hex = `#${[r, g, b, a].map(n => n.toString(16).padStart(2, '0')).join('')}`;
            expect(roundTrip(hex, 'hex', true)).toBe(hex);
            expect(roundTrip(hex.slice(0, 7), 'hex')).toBe(hex.slice(0, 7));
            const rgba = `rgba(${r}, ${g}, ${b}, ${alpha})`;
            expect(roundTrip(rgba, 'rgb', true)).toBe(rgba);
          }
        ),
        RUNS
      );
    });

    it('turns down a color function with any argument it cannot read as a number', async () => {
      // A word in place of a number is not a color the picker can know, so
      // it reads as nothing rather than as a guess.
      const word = fc.stringMatching(/^[a-z]{1,8}$/);
      await fc.assert(
        fc.property(
          functionParts,
          word,
          fc.nat(),
          ([name, args, commas], replacement, pick) => {
            const changed = args.map((arg, i) =>
              i === pick % args.length ? replacement : arg
            );
            expect(
              parseColor(writeFunction([name, changed, commas]))
            ).toBeNull();
          }
        ),
        RUNS
      );
    });

    it('writes hex and rgb that read back as exactly the text written', async () => {
      await fc.assert(
        fc.property(
          anyColor,
          fc.constantFrom('hex' as const, 'rgb' as const),
          fc.boolean(),
          (color, format, alpha) => {
            const text = formatColor(color, format, alpha);
            expect(roundTrip(text, format, alpha)).toBe(text);
          }
        ),
        RUNS
      );
    });

    it('writes hsl that reads back as the same color, and settles after one read', async () => {
      // HSL is written in whole numbers, so a saturation written for a color
      // a hair off black or white reads back as none: `hsl(0, 1%, 0%)` is
      // black and is written again as `hsl(0, 0%, 0%)`. The color is the
      // same, and the text written from it is then stable.
      await fc.assert(
        fc.property(anyColor, fc.boolean(), (color, alpha) => {
          const first = formatColor(color, 'hsl', alpha);
          const second = roundTrip(first, 'hsl', alpha);
          expect(
            sameColor(parseColor(first) as Hsva, parseColor(second) as Hsva)
          ).toBe(true);
          expect(roundTrip(second, 'hsl', alpha)).toBe(second);
        }),
        RUNS
      );
    });
  });
});
