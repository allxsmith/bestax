// `isSoft` on Tag and Notification (#3379): on a light page the look `isLight`
// gives, and on a dark one a dark tint of the same color with light text. The
// rules are in _tag.scss and _notification.scss, on the two lightnesses in
// _soft-tone.scss. These resolve the colors each element gets across Bulma's
// CSS and the partial, in either order and in a prefixed build
// (`css-cascade.ts`), then work them out from each scheme's variables and
// measure them (`contrast.ts`).
import { render } from '@testing-library/react';
import { Tag, type TagProps } from '../Tag';
import { Notification } from '../Notification';
import { ConfigProvider } from '../../helpers/Config';
import {
  bulmaCss,
  cascade,
  compilePartial,
  customProperty,
  rulesOf,
} from '../../__tests__/css-cascade';
import {
  contrast,
  schemesOf,
  substitute,
  type Vars,
} from '../../__tests__/contrast';
import { compileSheet } from '../../__tests__/compile-scss';

const COLORS = [
  undefined,
  'primary',
  'link',
  'info',
  'success',
  'warning',
  'danger',
  'white',
  'black',
  'light',
  'dark',
] as const;
type Color = (typeof COLORS)[number];

const SCHEMES = ['light', 'dark'] as const;
type Scheme = (typeof SCHEMES)[number];

type Look = Pick<TagProps, 'isLight' | 'isSoft'>;

const partials = (prefix = '') =>
  compilePartial('elements/delete', prefix) +
  compilePartial('elements/tag', prefix) +
  compilePartial('elements/notification', prefix);

const bestax = compileSheet('bestax.scss');

const builds: [string, string, string][] = [
  ['the partials after Bulma', '', bulmaCss() + partials()],
  ['the partials before Bulma', '', partials() + bulmaCss()],
  [
    'a prefixed build',
    'bulma-',
    bulmaCss('versions/bulma-prefixed.css') + partials('bulma-'),
  ],
  ['bestax.css', '', bestax],
];

const components = [
  ['Tag', 'tag'],
  ['Notification', 'notification'],
] as const;
type Name = (typeof components)[number][1];

/** The element a Tag or Notification renders. */
const elementOf = (name: Name, prefix: string, color: Color, look: Look) => {
  const Component = name === 'tag' ? Tag : Notification;
  return render(
    <ConfigProvider classPrefix={prefix}>
      <Component color={color} {...look}>
        Ready
      </Component>
    </ConfigProvider>
  ).container.querySelector(`.${prefix}${name}`) as HTMLElement;
};

/** What the rules of `css` set `property` to on `el`. */
const declared = (
  el: Element,
  css: string,
  property: string,
  forcedColors = false
) =>
  cascade(
    el,
    css,
    [property],
    (style, name) => style.getPropertyValue(name) || undefined,
    { forcedColors }
  )!;

/**
 * The background and text of `el` in a scheme, its variables substituted,
 * with `own` set over the ones the rules give it.
 */
const colorsOf = (
  el: Element,
  name: Name,
  css: string,
  vars: Vars,
  own: Vars = {}
) => {
  const mine: Vars = { ...vars };
  for (const key of ['h', 's', 'background-l', 'background-l-delta', 'color-l'])
    for (const state of key.endsWith('delta')
      ? ['', 'hover-', 'active-']
      : ['']) {
      const variable = `--bulma-${name}-${state}${key}`;
      const value = customProperty(el, css, variable);
      if (value) mine[variable] = value;
    }
  Object.assign(mine, own);
  return {
    background: substitute(declared(el, css, 'background-color'), mine),
    text: substitute(declared(el, css, 'color'), mine),
  };
};

describe.each(builds)('soft tones with %s', (_build, prefix, css) => {
  const schemes = schemesOf(rulesOf(css).rules);

  describe.each(components)('%s', (_component, name) => {
    const resolve = (color: Color, look: Look, scheme: Scheme, own?: Vars) =>
      colorsOf(
        elementOf(name, prefix, color, look),
        name,
        css,
        schemes[scheme],
        own
      );

    it.each(COLORS)('looks as isLight does on a light page (%s)', color => {
      const soft = resolve(color, { isSoft: true }, 'light');
      const light = resolve(color, { isLight: true }, 'light');
      // Two colors of one hue and saturation with a ratio of 1 are the same.
      expect(contrast(soft.background, light.background)).toBeCloseTo(1, 10);
      expect(contrast(soft.text, light.text)).toBeCloseTo(1, 10);
    });

    it.each(COLORS)(
      'is a dark tint with light text on a dark page (%s)',
      color => {
        const { background, text } = resolve(color, { isSoft: true }, 'dark');
        expect(contrast(background, 'hsl(0, 0%, 100%)')).toBeGreaterThan(6.5);
        expect(contrast(text, 'hsl(0, 0%, 0%)')).toBeGreaterThan(14);
      }
    );

    it.each(
      SCHEMES.flatMap(scheme => COLORS.map(color => [color, scheme] as const))
    )('has text at 4.5:1 or more (%s, %s)', (color, scheme) => {
      const { background, text } = resolve(color, { isSoft: true }, scheme);
      expect(contrast(background, text)).toBeGreaterThanOrEqual(4.5);
    });

    it('looks the same with isLight as well', () => {
      expect(
        resolve('success', { isSoft: true, isLight: true }, 'dark')
      ).toEqual(resolve('success', { isSoft: true }, 'dark'));
    });

    it("keeps the light variant's look where a theme moves its lightness", () => {
      const own = {
        [`--bulma-${name}-background-l`]: '80%',
        [`--bulma-${name}-color-l`]: '12%',
      };
      const soft = resolve('info', { isSoft: true }, 'light', own);
      const light = resolve('info', { isLight: true }, 'light', own);
      expect(contrast(soft.background, light.background)).toBeCloseTo(1, 10);
      expect(contrast(soft.text, light.text)).toBeCloseTo(1, 10);
    });

    // Bulma's `.is-skeleton` weighs one class, as `.tag` does, and lands after
    // it. A soft one that is loading matches the skeletons around it.
    it('leaves a loading one the skeleton background', () => {
      const Component = name === 'tag' ? Tag : Notification;
      const loading = (look: Look) =>
        render(
          <ConfigProvider classPrefix={prefix}>
            <Component color="success" skeleton {...look} />
          </ConfigProvider>
        ).container.querySelector(`.${prefix}${name}`)!;
      const soft = loading({ isSoft: true });
      expect(soft).toHaveClass(`${prefix}is-skeleton`);
      expect(declared(soft, css, 'background-color')).toBe(
        declared(loading({ isLight: true }), css, 'background-color')
      );
    });

    // isLight alone gets nothing from the soft rule: its class list is what it
    // was, and both its colors are the ones Bulma's own `.tag` or
    // `.notification` rule declares.
    it.each(COLORS)('leaves isLight alone as it was (%s)', color => {
      const el = elementOf(name, prefix, color, { isLight: true });
      const classes = [name, color && `is-${color}`, 'is-light'];
      expect(el.className).toBe(
        [...new Set(classes.filter(Boolean))].map(c => prefix + c).join(' ')
      );
      const bulma = bulmaCss(
        prefix ? 'versions/bulma-prefixed.css' : 'bulma.css'
      );
      const flat = (value: string) => value.replace(/\s+/g, '');
      for (const property of ['background-color', 'color'])
        expect(flat(declared(el, css, property))).toBe(
          flat(declared(el, bulma, property))
        );
    });
  });

  // _delete.scss paints a delete tag in the system's button colors there and
  // turns forcing off, so a tint under its cross would show and could hide it.
  it('leaves a delete tag the system colors on a forced-colors page', () => {
    const el = render(
      <ConfigProvider classPrefix={prefix}>
        <Tag isDelete isSoft color="danger" />
      </ConfigProvider>
    ).container.querySelector('button')!;
    expect(declared(el, css, 'background-color', true)).toMatch(
      /^buttonface$/i
    );
  });

  describe('a link tag under the pointer', () => {
    const deltaIn = (state: string) => ({
      '--bulma-tag-background-l-delta': `var(--bulma-tag-${state}-background-l-delta)`,
    });
    const resolve = (color: Color, look: Look, scheme: Scheme, own?: Vars) =>
      colorsOf(
        elementOf('tag', prefix, color, look),
        'tag',
        css,
        schemes[scheme],
        own
      );

    it.each(['hover', 'active'])(
      'moves as a light one does on a light page (%s)',
      state => {
        const own = deltaIn(state);
        const soft = resolve('info', { isSoft: true }, 'light', own);
        const light = resolve('info', { isLight: true }, 'light', own);
        expect(contrast(soft.background, light.background)).toBeCloseTo(1, 10);
        const rest = resolve('info', { isSoft: true }, 'light');
        expect(contrast(soft.background, rest.background)).toBeGreaterThan(1);
      }
    );

    it.each(
      ['hover', 'active'].flatMap(state =>
        COLORS.map(color => [state, color] as const)
      )
    )(
      'darkens on a dark page, so its text still reads (%s, %s)',
      (state, color) => {
        const rest = resolve(color, { isSoft: true }, 'dark');
        const moved = resolve(color, { isSoft: true }, 'dark', deltaIn(state));
        const before = contrast(rest.background, rest.text);
        expect(contrast(moved.background, moved.text)).toBeGreaterThan(before);
      }
    );
  });
});
