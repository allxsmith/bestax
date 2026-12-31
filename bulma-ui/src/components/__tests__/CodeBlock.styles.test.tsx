// `_codeblock.scss` takes over Bulma's `<pre>` inside a CodeBlock: the block
// draws the background, the code inside the `<pre>` takes the padding so a
// line's background can reach the edges, and each line is a block. These
// resolve its rules beside Bulma's own `pre` and `.content pre` rules, in
// either order, the way a browser would, with no prefix and under one. jsdom
// matches no pseudo-element and no forced colors, so the line numbers, the
// diff markers and the forced-colors rules are read from the sheet as text.
import { render } from '@testing-library/react';
import { CodeBlock } from '../CodeBlock';
import { Content } from '../../elements/Content';
import { ConfigProvider } from '../../helpers/Config';
import {
  cascade,
  compilePartial,
  compileSource,
  rulesOf,
} from '../../__tests__/css-cascade';

/**
 * The rules of `css` that style a `::before`, with the pseudo-element taken
 * off their selectors, so they match its element. jsdom matches no
 * pseudo-element, and the element's own rules are left out, since the
 * `::before` takes from them only what it inherits.
 */
function beforeRulesOf(css: string) {
  return rulesOf(css)
    .all.filter(({ rule }) => rule.selectorText.includes('::before'))
    .map(({ rule, within }) =>
      within.reduceRight((inner, at) => `${at} { ${inner} }`, rule.cssText)
    )
    .join('\n')
    .replace(/::before/g, '');
}

/** Each innermost `selector { declarations }` block, with the at-rules around it. */
function blocksOf(css: string) {
  const blocks: {
    context: string;
    selector: string;
    declarations: Record<string, string[]>;
  }[] = [];
  const open: string[] = [];
  let buffer = '';
  for (const char of css.replace(/\/\*[\s\S]*?\*\//g, '')) {
    if (char === '{') {
      open.push(buffer.replace(/\s+/g, ' ').trim());
      buffer = '';
    } else if (char === '}') {
      const head = open.pop()!;
      if (!head.startsWith('@')) {
        const declarations: Record<string, string[]> = {};
        for (const part of buffer.split(';')) {
          const colon = part.indexOf(':');
          if (colon < 0) continue;
          (declarations[part.slice(0, colon).trim()] ??= []).push(
            part
              .slice(colon + 1)
              .replace(/\s+/g, ' ')
              .trim()
          );
        }
        blocks.push({
          context: open.filter(o => o.startsWith('@')).join(' | '),
          selector: head,
          declarations,
        });
      }
      buffer = '';
    } else {
      buffer += char;
    }
  }
  return blocks;
}

describe.each([
  ['no prefix', ''],
  ['a class prefix', 'bestax-'],
])('the CodeBlock partial with %s', (_label, prefix) => {
  const partial = compilePartial('components/codeblock', prefix);
  const bulma = compileSource(
    `@use 'bulma/sass/utilities/initial-variables' with ($class-prefix: '${prefix}');
     @use 'bulma/sass/base/generic';
     @use 'bulma/sass/elements/content';`
  );
  const blocks = blocksOf(partial);
  const c = (name: string) => `.${prefix}${name}`;

  /** The declarations of the rule with exactly this selector, in this context. */
  const find = (selector: string, context = '') => {
    const block = blocks.find(
      b => b.selector === selector && b.context === context
    );
    if (!block) throw new Error(`no rule for ${selector} in "${context}"`);
    return block.declarations;
  };

  /** A rendered block's parts, inside Bulma's `.content`. */
  const parts = (wrap = false) => {
    const { container } = render(
      <ConfigProvider classPrefix={prefix}>
        <Content>
          <CodeBlock
            code={'const a = 1;\nconst b = 2;'}
            showLineNumbers
            addedLines={[2]}
            defaultWrap={wrap}
          />
        </Content>
      </ConfigProvider>
    );
    return {
      pre: container.querySelector('pre')!,
      code: container.querySelector('code')!,
      line: container.querySelectorAll(c('code-block-line'))[0],
      added: container.querySelectorAll(c('code-block-line'))[1],
    };
  };

  const value = (el: Element, css: string, property: string) =>
    cascade(
      el,
      css,
      [property],
      (style, p) => style.getPropertyValue(p) || undefined
    );

  it.each([
    ['Bulma first', () => bulma + partial],
    ['the partial first', () => partial + bulma],
  ])(
    'moves the padding from the pre to the code, and lets the block draw the background, with %s',
    (_order, sheet) => {
      const css = sheet();
      const { pre, code } = parts();
      expect(value(pre, css, 'padding')).toBe('0px');
      expect(value(pre, css, 'margin')).toBe('0px');
      expect(value(pre, css, 'overflow')).toBe('auto');
      expect(value(pre, css, 'background-color')).toBe('transparent');
      expect(value(pre, css, 'color')).toBe('inherit');
      expect(value(code, css, 'padding')).toBe(
        'var(--bulma-code-block-padding-block) var(--bulma-code-block-padding-inline)'
      );
      expect(value(code, css, 'display')).toBe('block');
      expect(value(code, css, 'width')).toBe('max-content');
      // Bulma's `pre` doesn't wrap, and the block keeps that until it's told to.
      expect(value(pre, css, 'white-space')).toBe('pre');
    }
  );

  it.each([
    ['Bulma first', () => bulma + partial],
    ['the partial first', () => partial + bulma],
  ])('wraps long lines anywhere when wrapped, with %s', (_order, sheet) => {
    const css = sheet();
    const { pre, code } = parts(true);
    expect(value(pre, css, 'white-space')).toBe('pre-wrap');
    expect(value(pre, css, 'overflow-wrap')).toBe('anywhere');
    expect(value(code, css, 'width')).toBe('auto');
  });

  it('draws each line as a block that reaches over the code’s padding', () => {
    const { line, added } = parts();
    expect(value(line, partial, 'display')).toBe('block');
    expect(value(line, partial, 'margin-inline')).toBe(
      'calc(-1 * var(--bulma-code-block-padding-inline))'
    );
    expect(value(line, partial, 'text-decoration')).toBe('none');
    expect(value(line, partial, 'background-color')).toBe('transparent');
    expect(value(added, partial, 'text-decoration')).toBe('none');
    expect(value(added, partial, 'background-color')).toBe(
      'var(--bulma-code-block-added-background)'
    );
  });

  it('registers its variables on the block, from Bulma’s tokens', () => {
    const root = Object.fromEntries(
      blocks
        .filter(b => b.selector === c('code-block') && b.context === '')
        .flatMap(b => Object.entries(b.declarations))
        .map(([name, values]) => [name, values[0]])
    );
    expect(root).toMatchObject({
      '--bulma-code-block-background': 'var(--bulma-pre-background)',
      '--bulma-code-block-color': 'var(--bulma-pre)',
      '--bulma-code-block-line-number-color': 'var(--bulma-code-block-color)',
      '--bulma-code-block-token-keyword-color': 'var(--bulma-link-on-scheme)',
      '--bulma-code-block-token-string-color': 'var(--bulma-success-on-scheme)',
      '--bulma-code-block-token-number-color': 'var(--bulma-warning-on-scheme)',
      '--bulma-code-block-token-comment-color': 'var(--bulma-text)',
      '--bulma-code-block-token-function-color': 'var(--bulma-info-on-scheme)',
      '--bulma-code-block-token-tag-color': 'var(--bulma-danger-on-scheme)',
      '--bulma-code-block-added-background':
        'hsl(var(--bulma-success-h), var(--bulma-success-s), calc(var(--bulma-background-l) - 3%))',
      'background-color': 'var(--bulma-code-block-background)',
      color: 'var(--bulma-code-block-color)',
    });
    // No token takes the brand color.
    expect(Object.values(root).filter(v => v.includes('primary'))).toEqual([]);
  });

  it('spaces the header’s buttons by a variable of its own', () => {
    const root = blocks.find(
      b =>
        b.selector === c('code-block') &&
        b.declarations['--bulma-code-block-actions-gap']
    )!;
    expect(root.declarations['--bulma-code-block-actions-gap']).toEqual([
      '0.25em',
    ]);
    expect(find(c('code-block-actions')).gap).toEqual([
      'var(--bulma-code-block-actions-gap)',
    ]);
  });

  it('colors each token type from its own variable, in its own class', () => {
    for (const type of [
      'keyword',
      'string',
      'number',
      'comment',
      'function',
      'type',
      'property',
      'tag',
      'attribute',
      'operator',
      'punctuation',
      'variable',
    ]) {
      expect(find(c(`code-block-token-${type}`)).color).toEqual([
        `var(--bulma-code-block-token-${type}-color)`,
      ]);
    }
    expect(find(c('code-block-token-comment'))['font-style']).toEqual([
      'var(--bulma-code-block-token-comment-font-style)',
    ]);
  });

  it('draws line numbers and diff markers as content no screen reader reads, and no one can select', () => {
    const line = `${c('code-block-line')}::before`;
    const numbers = `${c('code-block')}${c('has-line-numbers')} ${line}`;
    const diff = `${c('code-block')}${c('has-diff')} ${c('code-block-line')}`;
    const both = `${c('code-block')}${c('has-line-numbers')}${c('has-diff')} ${c('code-block-line')}`;
    expect(find(numbers).content).toEqual([
      'attr(data-line)',
      'attr(data-line) / ""',
    ]);
    expect(find(`${diff}::before`).content).toEqual(['" "', '" " / ""']);
    expect(find(`${diff}${c('is-added')}::before`).content).toEqual([
      '"+"',
      '"+" / ""',
    ]);
    expect(find(`${diff}${c('is-removed')}::before`).content).toEqual([
      '"-"',
      '"-" / ""',
    ]);
    expect(find(`${both}${c('is-added')}::before`).content).toEqual([
      'attr(data-line) " +"',
      'attr(data-line) " +" / ""',
    ]);
    const gutter = blocks.find(
      b =>
        b.selector.includes(`${c('has-line-numbers')} ${line}`) &&
        b.declarations['user-select']
    )!;
    expect(gutter.selector).toContain(`${c('has-diff')} ${line}`);
    expect(gutter.declarations).toMatchObject({
      'user-select': ['none'],
      'white-space': ['pre'],
      color: ['var(--bulma-code-block-line-number-color)'],
      width: ['var(--code-block-gutter-width, 0ch)'],
    });
  });

  it('draws a highlighted line in Mark and MarkText in forced colors, everything in it included', () => {
    const forced = '@media (forced-colors: active)';
    const highlighted = `${c('code-block-line')}${c('is-highlighted')}`;
    expect(find(highlighted, forced)).toEqual({
      'forced-color-adjust': ['none'],
      'background-color': ['Mark'],
      color: ['MarkText'],
      'box-shadow': ['none'],
    });
    expect(find(`${highlighted} *`, forced)).toEqual({
      color: ['MarkText'],
    });
  });

  it.each([
    ['line numbers', { showLineNumbers: true }],
    ['a diff gutter', { addedLines: [2] }],
    ['both', { showLineNumbers: true, removedLines: [2] }],
  ])(
    'draws the gutter of a highlighted line in MarkText in forced colors, with %s',
    (_label, gutter) => {
      const { container } = render(
        <ConfigProvider classPrefix={prefix}>
          <CodeBlock code={'a\nb\nc'} highlightLines={[1]} {...gutter} />
        </ConfigProvider>
      );
      const [highlightedLine, , plainLine] = Array.from(
        container.querySelectorAll(c('code-block-line'))
      );
      const css = beforeRulesOf(partial);
      const color = (el: Element, forcedColors: boolean) =>
        cascade(
          el,
          css,
          ['color'],
          (style, p) => style.getPropertyValue(p) || undefined,
          { forcedColors }
        );
      // jsdom writes a system color in lower case.
      expect(color(highlightedLine, true)?.toLowerCase()).toBe('marktext');
      // Elsewhere the gutter keeps its own color.
      expect(color(plainLine, true)).toBe(
        'var(--bulma-code-block-line-number-color)'
      );
      expect(color(highlightedLine, false)).toBe(
        'var(--bulma-code-block-line-number-color)'
      );
    }
  );

  it.each([
    ['Bulma first', () => bulma + partial],
    ['the partial first', () => partial + bulma],
  ])(
    'cuts collapsed code off rather than scrolling down, with %s',
    (_order, sheet) => {
      const css = sheet();
      const block = (open: boolean) => {
        const { container } = render(
          <ConfigProvider classPrefix={prefix}>
            <Content>
              <CodeBlock
                code={'const a = 1;\nconst b = 2;'}
                maxHeight={200}
                isCollapsible
                defaultOpen={open}
              />
            </Content>
          </ConfigProvider>
        );
        return {
          pre: container.querySelector('pre')!,
          code: container.querySelector('code')!,
        };
      };
      const collapsed = block(false);
      expect(value(collapsed.pre, css, 'overflow-y')).toBe('hidden');
      // The block draws the background, collapsed or not.
      expect(value(collapsed.pre, css, 'background-color')).toBe('transparent');
      // Shown in full, it's the block it always was.
      const shown = block(true);
      expect(value(shown.pre, css, 'overflow')).toBe('auto');
      expect(value(shown.pre, css, 'overflow-y')).toBeUndefined();
    }
  );

  it('fades collapsed code under a band in the code’s bottom padding, stuck to the bottom of the view', () => {
    const fade = find(
      `${c('code-block')}${c('is-collapsed')} ${c('code-block-code')}::after`
    );
    expect(fade).toEqual({
      content: ['""'],
      display: ['block'],
      position: ['sticky'],
      bottom: ['0'],
      height: ['var(--bulma-code-block-padding-block)'],
      'margin-inline': ['calc(-1 * var(--bulma-code-block-padding-inline))'],
      'margin-bottom': ['calc(-1 * var(--bulma-code-block-padding-block))'],
      'background-image': [
        'linear-gradient(transparent, var(--bulma-code-block-fade-color))',
      ],
      'pointer-events': ['none'],
      'user-select': ['none'],
    });
    // Forced colors draws the code at full strength, with no fade.
    expect(
      find(
        `${c('code-block')}${c('is-collapsed')} ${c('code-block-code')}::after`,
        '@media (forced-colors: active)'
      )
    ).toEqual({ display: ['none'] });
  });

  it('rules the footer off from the code the way the header is, and fades into the block’s background, unless their variables say otherwise', () => {
    expect(find(c('code-block-footer'))).toEqual({
      display: ['flex'],
      'justify-content': ['center'],
      padding: ['var(--bulma-code-block-footer-padding)'],
      'border-top': [
        'var(--bulma-code-block-footer-border-width) solid var(--bulma-code-block-footer-border-color)',
      ],
    });
    const root = Object.fromEntries(
      blocks
        .filter(b => b.selector === c('code-block') && b.context === '')
        .flatMap(b => Object.entries(b.declarations))
        .map(([name, values]) => [name, values[0]])
    );
    expect(root).toMatchObject({
      '--bulma-code-block-footer-padding':
        'var(--bulma-code-block-header-padding)',
      '--bulma-code-block-footer-border-width':
        'var(--bulma-code-block-header-border-width)',
      '--bulma-code-block-footer-border-color':
        'var(--bulma-code-block-header-border-color)',
      '--bulma-code-block-fade-color': 'var(--bulma-code-block-background)',
    });
  });

  it('squares the code’s last corners over the footer', () => {
    expect(
      find(
        `${c('code-block')} > ${c('code-block-body')}:has(+ ${c('code-block-footer')})`
      )
    ).toEqual({
      'border-end-start-radius': ['0'],
      'border-end-end-radius': ['0'],
    });
  });

  it('prints collapsed code in full, with no fade and no button', () => {
    const print = '@media print';
    expect(
      find(
        `${c('code-block')}${c('is-collapsed')} > ${c('code-block-body')}`,
        print
      )
    ).toEqual({ 'max-height': ['none !important'] });
    expect(
      find(
        `${c('code-block')}${c('is-collapsed')} ${c('code-block-code')}::after, ${c('code-block-footer')}`,
        print
      )
    ).toEqual({ display: ['none'] });
  });

  it('uses only prefixed classes', () => {
    if (!prefix) return;
    for (const { selector } of blocks) {
      for (const name of selector.match(/\.[\w-]+/g) ?? []) {
        expect(name.startsWith(`.${prefix}`)).toBe(true);
      }
    }
  });
});
