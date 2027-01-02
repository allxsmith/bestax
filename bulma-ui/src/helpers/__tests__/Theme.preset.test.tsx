import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as themes from '../../themes';
import { ConfigProvider } from '../Config';
import { resetDevWarnings } from '../devWarnings';
import { Theme, type ThemePreset } from '../Theme';

const { fennel, mono } = themes;

const preset = () =>
  document.getElementById('bestax-bulma-theme-preset')?.textContent;

describe('the ready-made themes', () => {
  const dir = path.resolve(__dirname, '../../themes');
  const files = readdirSync(dir).filter(file => file.endsWith('.css'));

  it('has every stylesheet, under its id in camelCase, and its text', () => {
    expect(
      Object.values(themes)
        .map(({ id }) => `${id}.css`)
        .sort()
    ).toEqual(files.sort());
    for (const [key, theme] of Object.entries(themes)) {
      expect(key).toBe(
        theme.id.replace(/-(\w)/g, (_, c: string) => c.toUpperCase())
      );
      const source = readFileSync(path.join(dir, `${theme.id}.css`), 'utf8');
      expect(theme.css).toBe(source);
      expect(source).toContain(`/* ${theme.name}, a bestax theme.`);
    }
  });
});

describe('Theme preset', () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([true, false])(
    'writes the theme for the page, and withdraws it, isRoot %s',
    isRoot => {
      const { rerender, unmount } = render(
        <Theme isRoot={isRoot} preset={fennel}>
          app
        </Theme>
      );
      expect(preset()).toBe(fennel.css);
      rerender(
        <Theme isRoot={isRoot} preset={mono}>
          app
        </Theme>
      );
      expect(preset()).toBe(mono.css);
      rerender(<Theme isRoot={isRoot}>app</Theme>);
      expect(preset()).toBeUndefined();
      rerender(
        <Theme isRoot={isRoot} preset={mono}>
          app
        </Theme>
      );
      unmount();
      expect(preset()).toBeUndefined();
    }
  );

  it('keeps the variables of root Themes after it, whichever came first', () => {
    const { rerender } = render(
      <Theme isRoot primaryH="10">
        app
      </Theme>
    );
    rerender(
      <Theme isRoot primaryH="10" preset={fennel}>
        app
      </Theme>
    );
    const ids = [...document.head.querySelectorAll('style[id]')].map(
      ({ id }) => id
    );
    expect(ids).toEqual([
      'bestax-bulma-theme-preset',
      'bestax-bulma-theme-vars',
    ]);
  });

  it('wears the inner of two themes, then the outer once it goes', () => {
    const tree = (inner?: ThemePreset) => (
      <Theme isRoot preset={fennel}>
        <Theme preset={inner}>app</Theme>
      </Theme>
    );
    const { rerender } = render(tree(mono));
    expect(preset()).toBe(mono.css);
    rerender(tree());
    expect(preset()).toBe(fennel.css);
  });

  it('takes the class prefix in its classes and its scheme attribute', () => {
    render(
      <ConfigProvider classPrefix="bestax-">
        <Theme isRoot preset={fennel}>
          app
        </Theme>
      </ConfigProvider>
    );
    const css = preset()!.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).toContain(
      ":root,\n[data-bestax-theme='light'],\n.bestax-theme-light {"
    );
    expect(css).toContain('.bestax-styled-checkbox.bestax-is-warning');
    expect(css).not.toMatch(/\[data-theme|\.(?!bestax-)[a-z]/);
    // Nothing but the names changed.
    expect(css.replace(/bestax-/g, '')).toBe(
      fennel.css.replace(/\/\*[\s\S]*?\*\//g, '')
    );
  });

  it('puts the prefix in selectors and nowhere else', () => {
    const own = {
      id: 'own',
      name: 'Own',
      css: [
        "@import url('print.css');",
        '@layer look.base { a[href$=".pdf"].tag { color: red } }',
        '@media (min-width: 40.5rem) { .card:hover { content: ".x" } }',
        ".card { background: url('/img/paper.png') }",
      ].join('\n'),
    };
    render(
      <ConfigProvider classPrefix="bestax-">
        <Theme isRoot preset={own}>
          app
        </Theme>
      </ConfigProvider>
    );
    expect(preset()).toBe(
      own.css.replace('.tag', '.bestax-tag').replace(/\.card/g, '.bestax-card')
    );
  });

  it("reads past comments and strings to a rule's selectors", () => {
    const own = {
      id: 'own',
      name: 'Own',
      css: [
        "/* A page's own. See base.css; not @layer { */",
        "[data-theme='dark'] .card, .tag[title='a;b{c\\'.d'] { color: red }",
        '.a { content: "}.b{"; .c & { color: red } }',
        '/* Never closed .d { }',
      ].join('\n'),
    };
    render(
      <ConfigProvider classPrefix="bestax-">
        <Theme isRoot preset={own}>
          app
        </Theme>
      </ConfigProvider>
    );
    expect(preset()).toBe(
      own.css
        .replace('[data-theme', '[data-bestax-theme')
        .replace('.card', '.bestax-card')
        .replace('.tag', '.bestax-tag')
        .replace('.a {', '.bestax-a {')
        .replace('.c &', '.bestax-c &')
    );
  });

  it('writes the stylesheet as text, which no tag in it can end', () => {
    const css = '.card { --x: "</style><img src=x onerror=alert(1)>" }';
    render(
      <Theme isRoot preset={{ id: 'own', name: 'Own', css }}>
        app
      </Theme>
    );
    expect(preset()).toBe(css);
    expect(document.head.querySelector('img')).toBeNull();
  });

  it("keeps Bulma's names under a prefix a selector can't hold", () => {
    render(
      <ConfigProvider classPrefix="a:b-">
        <Theme isRoot preset={fennel}>
          app
        </Theme>
      </ConfigProvider>
    );
    expect(preset()).toBe(fennel.css);
  });

  it('warns about a name in place of a theme, and applies nothing', () => {
    resetDevWarnings();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      // @ts-expect-error -- a name, as untyped code may pass
      <Theme isRoot preset="fennel">
        app
      </Theme>
    );
    expect(preset()).toBeUndefined();
    expect(warn).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining("import { fennel } from '@allxsmith/")
    );
  });

  it('leaves a server render to the stylesheet', () => {
    expect(
      renderToString(
        <Theme isRoot preset={fennel}>
          app
        </Theme>
      )
    ).toBe('app');
  });
});
