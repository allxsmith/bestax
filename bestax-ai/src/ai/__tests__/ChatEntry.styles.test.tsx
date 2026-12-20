// jsdom does no layout and evaluates no media query, so className assertions
// can't see what the stylesheet does. These compile the kit's real Sass, both
// builds, load it into the page, and read the computed style, or the rules a
// media query holds, for what a reader relies on: the name hidden without
// Bulma's helpers, a user's message at its own edge, a bubble that keeps its
// edge in forced colors, and dots that hold still for reduced motion.
import type { ReactElement } from 'react';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { render } from '@testing-library/react';
import { ConfigProvider } from '@allxsmith/bestax-bulma';
import { ChatEntry } from '../ChatEntry';

/** The little of Sass's API these use. */
interface Sass {
  compile(path: string, options: Record<string, unknown>): { css: string };
  Logger: { silent: unknown };
}

const PACKAGE = join(__dirname, '..', '..', '..');
const SCSS = join(PACKAGE, 'src', 'scss');
const fromPackage = createRequire(join(PACKAGE, 'package.json'));
// Sass is bulma-ui's dev dependency: the kit's stylesheets build through
// bulma-ui's stylesheet build (rollup.config.js), so it loads from there.
const sass = createRequire(join(PACKAGE, '..', 'bulma-ui', 'package.json'))(
  'sass'
) as Sass;

/** bestax-bulma's Sass by the package path a partial names it by. */
const LIBRARY = '@allxsmith/bestax-bulma/scss/';
const libraryScss = {
  findFileUrl(url: string) {
    if (!url.startsWith(LIBRARY)) return null;
    const root = dirname(fromPackage.resolve('@allxsmith/bestax-bulma/scss'));
    return pathToFileURL(join(root, url.slice(LIBRARY.length)));
  },
};

const compile = (entry: string) =>
  sass.compile(join(SCSS, entry), {
    loadPaths: [SCSS, join(PACKAGE, 'node_modules')],
    importers: [libraryScss],
    quietDeps: true,
    logger: sass.Logger.silent,
  }).css;

const BUILDS = [
  ['plain', 'bestax-ai.scss', ''],
  ['prefixed', 'versions/bestax-ai-prefixed.scss', 'bestax-'],
] as const;

describe.each(BUILDS)('ChatEntry in the %s build', (_, entry, prefix) => {
  let css: string;
  let style: HTMLStyleElement;

  beforeAll(() => {
    css = compile(entry);
    style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
  });

  afterAll(() => style.remove());

  const renderInBuild = (element: ReactElement) =>
    render(<ConfigProvider classPrefix={prefix}>{element}</ConfigProvider>);

  /** The style rules a media query holds, by its condition. */
  const rulesIn = (condition: string) =>
    Array.from(style.sheet!.cssRules)
      .filter(
        (rule): rule is CSSMediaRule =>
          rule instanceof CSSMediaRule &&
          rule.media.mediaText.includes(condition)
      )
      .flatMap(rule => Array.from(rule.cssRules) as CSSStyleRule[]);

  it("hides the name visually without Bulma's helpers, and shows it with showName", () => {
    const { getByRole, rerender } = renderInBuild(
      <ChatEntry sender="assistant">Hi</ChatEntry>
    );
    expect(getComputedStyle(getByRole('heading')).position).toBe('absolute');
    rerender(
      <ConfigProvider classPrefix={prefix}>
        <ChatEntry sender="assistant" showName>
          Hi
        </ChatEntry>
      </ConfigProvider>
    );
    expect(getComputedStyle(getByRole('heading')).position).not.toBe(
      'absolute'
    );
  });

  it("puts a user's message, and its avatar, at the inline end", () => {
    const { getByRole } = renderInBuild(
      <>
        <ChatEntry sender="user">Hi</ChatEntry>
        <ChatEntry sender="assistant">Hello</ChatEntry>
      </>
    );
    const user = getByRole('article', { name: 'You' });
    const assistant = getByRole('article', { name: 'Assistant' });
    expect(getComputedStyle(user).display).toBe('flex');
    expect(getComputedStyle(user).flexDirection).toBe('row-reverse');
    expect(getComputedStyle(assistant).flexDirection).not.toBe('row-reverse');
  });

  it("gives a bubble an edge forced colors draw, and keeps a user's line breaks", () => {
    const { getByRole } = renderInBuild(
      <>
        <ChatEntry sender="user">{'Line one\nLine two'}</ChatEntry>
        <ChatEntry sender="assistant">Hello</ChatEntry>
      </>
    );
    const content = (name: string) =>
      getByRole('article', { name }).querySelector<HTMLElement>(
        `.${prefix}chat-entry-content`
      )!;
    const bubble = getComputedStyle(content('You'));
    expect(bubble.borderTopStyle).toBe('solid');
    expect(bubble.borderTopColor).toMatch(/^(transparent|rgba\(0, 0, 0, 0\))$/);
    expect(bubble.whiteSpace).toBe('pre-wrap');
    const prose = getComputedStyle(content('Assistant'));
    expect(prose.borderTopStyle).not.toBe('solid');
    expect(prose.whiteSpace).not.toBe('pre-wrap');
  });

  it('holds the dots still for reduced motion, and draws them in forced colors', () => {
    const dot = `.${prefix}chat-entry-indicator-dot`;
    const calm = rulesIn('prefers-reduced-motion: reduce').find(
      rule => rule.selectorText === dot
    );
    expect(calm?.style.getPropertyValue('animation')).toBe('none');
    expect(calm?.style.getPropertyValue('opacity')).toBe(
      'var(--bulma-chat-entry-dot-still-opacity)'
    );
    const forced = rulesIn('forced-colors: active').find(
      rule => rule.selectorText === dot
    );
    expect(
      forced?.style.getPropertyValue('background-color').toLowerCase()
    ).toBe('canvastext');
    expect(forced?.cssText).toMatch(/forced-color-adjust:\s*none/);
  });

  it("wraps a long word without shrinking a reply's table to fit", () => {
    const { container } = renderInBuild(
      <ChatEntry sender="assistant">Hi</ChatEntry>
    );
    const content = container.querySelector<HTMLElement>(
      `.${prefix}chat-entry-content`
    )!;
    // `anywhere` would make every table cell's narrowest width a letter.
    expect(getComputedStyle(content).overflowWrap).toBe('break-word');
  });

  it("outranks Bulma's content headings on a shown name", () => {
    // jsdom's computed style takes no account of specificity, so this reads
    // the rule: Bulma's `.content h2` is one class and an element, so the
    // name's rule needs two classes to keep its size and margin there.
    const rule = Array.from(style.sheet!.cssRules).find(
      (each): each is CSSStyleRule =>
        each instanceof CSSStyleRule &&
        each.selectorText.endsWith(`.${prefix}chat-entry-name`) &&
        each.style.getPropertyValue('font-size') === 'inherit'
    );
    expect(
      rule?.selectorText.match(/\.[\w-]+/g)?.length
    ).toBeGreaterThanOrEqual(2);
    expect(rule?.style.getPropertyValue('margin')).toMatch(/^0(px)?$/);
  });

  it('holds only ASCII and no url(), so CodeSandbox can import it from the package', () => {
    // Sass writes a byte-order mark before a sheet with any other character,
    // which CodeSandbox keeps, breaking the first rule, and CodeSandbox
    // doesn't rewrite a relative url() in a package's CSS.
    expect(css).not.toMatch(/[^\t\n\r -~]/);
    expect(css).not.toMatch(/url\(/);
  });

  it('animates the dots by keyframes it defines', () => {
    const { container } = renderInBuild(
      <ChatEntry sender="assistant" status="streaming" />
    );
    const dots = container.querySelectorAll(
      `.${prefix}chat-entry-indicator-dot`
    );
    expect(dots).toHaveLength(3);
    expect(css).toMatch(/@keyframes chat-entry-dot\s*\{/);
    expect(css).toMatch(
      new RegExp(
        `\\.${prefix}chat-entry-indicator-dot\\s*\\{[^}]*animation:\\s*chat-entry-dot `
      )
    );
  });
});
