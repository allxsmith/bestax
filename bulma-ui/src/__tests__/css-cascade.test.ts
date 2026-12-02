// The styles suites trust `cascade` and `declaredFor` to resolve a sheet the
// way a browser does, and both keep what they work out about a sheet between
// calls (#2455). These hold them to a browser's answer on small sheets, and
// to the right sheet when a suite moves between several.
import { cascade, declaredFor, memoize } from './css-cascade';

/** An element with `classes`, inside a `<section>`. */
const elementWith = (classes: string) => {
  const section = document.createElement('section');
  const el = document.createElement('div');
  el.className = classes;
  section.appendChild(el);
  return el;
};

const declared = (style: CSSStyleDeclaration, property: string) =>
  style.getPropertyValue(property).trim() || undefined;

const colorOf = (
  el: Element,
  css: string,
  options?: Parameters<typeof cascade>[4]
) => cascade(el, css, ['color'], declared, options);

describe('cascade', () => {
  it('ranks importance, then specificity, then source order', () => {
    const el = elementWith('a b');
    expect(colorOf(el, '.a { color: red; } .a { color: blue; }')).toBe('blue');
    expect(colorOf(el, '.a.b { color: red; } .a { color: blue; }')).toBe('red');
    expect(
      colorOf(el, '.a { color: red !important; } .a.b { color: blue; }')
    ).toBe('red');
    // Within a rule, the later declaration.
    expect(colorOf(el, '.a { color: red; color: green; }')).toBe('green');
  });

  it('counts only the rules that match, and reads no pseudo-element', () => {
    const el = elementWith('a');
    expect(colorOf(el, '.b { color: red; } .a::before { color: red; }')).toBe(
      undefined
    );
    expect(colorOf(el, '.b, section .a { color: red; }')).toBe('red');
  });

  it('reads a longhand from the shorthand that sets it', () => {
    const el = elementWith('a');
    expect(
      cascade(
        el,
        '.a { background: red; } .a.a { background-color: blue; }',
        ['background-color', 'background'],
        declared
      )
    ).toBe('blue');
  });

  it('drops the rules that use :has() for a browser without it', () => {
    const el = elementWith('a');
    const css = '.a { color: red; } section:has(.a) .a { color: blue; }';
    expect(colorOf(el, css)).toBe('blue');
    expect(colorOf(el, css, { has: false })).toBe('red');
  });

  it('applies a forced-colors block only on a forced-colors page', () => {
    const el = elementWith('a');
    const css =
      '.a { color: red; } @media (forced-colors: active) { .a { color: purple; } }';
    expect(colorOf(el, css, { forcedColors: true })).toBe('purple');
    expect(colorOf(el, css, { forcedColors: false })).toBe('red');
    expect(() => colorOf(el, css)).toThrow(
      '@media (forced-colors: active) sets color on .a, in a block this ' +
        'resolver does not walk.'
    );
  });

  it('fails on a matching rule in a block it does not walk that sets the property', () => {
    const el = elementWith('a');
    const css =
      '.a { color: red; } @media (min-width: 1px) { .a { color: blue; } }';
    expect(() => colorOf(el, css)).toThrow(
      '@media (min-width: 1px) sets color on .a'
    );
    // One that sets another property, or matches something else, is no
    // concern of this one's.
    expect(
      colorOf(
        el,
        '.a { color: red; } @media (min-width: 1px) { .a { opacity: 0; } .b { color: blue; } }'
      )
    ).toBe('red');
  });

  it('answers from the sheet it is given, moving between several', () => {
    const el = elementWith('a');
    const sheets = Array.from({ length: 12 }, (_, i) => `.a { --x: v${i}; }`);
    const x = (css: string) => cascade(el, css, ['--x'], declared);
    // More sheets than it keeps, twice round, so each is read both fresh and
    // from what it kept.
    for (const round of [0, 1]) {
      sheets.forEach((css, i) => {
        expect([round, x(css)]).toEqual([round, `v${i}`]);
        expect([round, x(sheets[0])]).toEqual([round, 'v0']);
      });
    }
  });
});

describe('declaredFor', () => {
  it('lists what matching rules declare, at rest and per at-rule, in source order', () => {
    const el = elementWith('a');
    const css = [
      '.a { color: red; opacity: 0.5; }',
      '@media (forced-colors: active) { .a { color: purple; } }',
      '.b { color: blue; }',
      '.a { color: green; }',
      '@media (forced-colors: active) { .a { opacity: 1; } .b { opacity: 0; } }',
      '@media print { .a { color: black; } }',
    ].join('\n');
    expect(declaredFor(el, css, ['color', 'opacity'])).toEqual({
      atRest: ['color: red', 'opacity: 0.5', 'color: green'],
      '@media (forced-colors: active)': ['color: purple', 'opacity: 1'],
      '@media print': ['color: black'],
    });
    expect(declaredFor(el, '.b { color: blue; }', ['color'])).toEqual({
      atRest: [],
    });
  });
});

describe('memoize', () => {
  it('makes each key once, and makes again only what it let go', () => {
    const made: string[] = [];
    const upper = memoize(key => {
      made.push(key);
      return key.toUpperCase();
    }, 2);
    expect(['a', 'b', 'a', 'c', 'a', 'b'].map(upper)).toEqual([
      'A',
      'B',
      'A',
      'C',
      'A',
      'B',
    ]);
    // `c` let `b` go, the one used longest ago, and kept `a`.
    expect(made).toEqual(['a', 'b', 'c', 'b']);
  });

  it('keeps everything when no limit is given', () => {
    let calls = 0;
    const same = memoize(key => {
      calls++;
      return key;
    });
    for (const key of ['a', 'b', 'c', 'a', 'b', 'c']) same(key);
    expect(calls).toBe(3);
  });
});
