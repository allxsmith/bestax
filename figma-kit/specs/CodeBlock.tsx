import { CodeBlock, Button, Paragraph } from '@allxsmith/bestax-bulma';
import { kit, val, type KitSet } from 'kit';
// a small highlighter, so the pictures show every token color
const re =
  /(\/\/.*)|('[^']*'|"[^"]*")|\b(const|let|return|function|import|from|export|if|else|await|async)\b|\b(\d+)\b|(<\/?[A-Za-z]\w*)|\b([A-Z]\w*)\b|(\w+)(?=\()/g;
const types = [
  'comment',
  'string',
  'keyword',
  'number',
  'tag',
  'type',
  'function',
] as const;
const line = (t: string) => {
  const out: any[] = [];
  let at = 0;
  for (const m of t.matchAll(re)) {
    if (m.index > at) out.push({ content: t.slice(at, m.index) });
    out.push({ content: m[0], type: types[m.slice(1).findIndex(Boolean)] });
    at = m.index + m[0].length;
  }
  if (at < t.length) out.push({ content: t.slice(at) });
  return out;
};
const colored = (code: string) => ({
  lines: code.split('\n').map(line),
  state: null,
});
const plain = (code: string) => ({
  lines: code.split('\n').map(t => [{ content: t, type: 'variable' as const }]),
  state: null,
});
const SAVE = `import { Button } from '@allxsmith/bestax-bulma';

// Saves the draft, then says so
export function SaveDraft({ draft }) {
  const save = () => post('/drafts', draft);
  return <Button onClick={save}>Save</Button>;
}`;
const LONG = `${SAVE}

// Tries three times before it gives up
async function post(url, body) {
  for (let i = 0; i < 3; i++) {
    const res = await fetch(url, { method: 'POST', body });
    if (res.ok) return res.json();
  }
}`;
// The line numbers, diff markers and gutter rule are CSS pseudo-elements and a background. Here they become layers, so they
// can be drawn. The buttons with drawn glyphs stay layers too.
const act: KitSet['act'] = (host, v) => {
  if (v.state === 'focused')
    host.querySelector<HTMLElement>('.code-block-body')!.style.borderRadius =
      '3px'; // the ring sits 3px inside
  for (const b of host.querySelectorAll<HTMLElement>(
    '.is-collapsed .code-block-body'
  ))
    b.style.height = `${b.offsetHeight}px`; // a fixed height, so Figma cuts it off too

  for (const b of host.querySelectorAll(
    '.code-block-actions .button, .code-block-footer .button'
  ))
    if (b.querySelector('svg')) b.setAttribute('data-kit-raw', '');
  // full-width lines without the negative margins, so they fill the slot
  for (const c of host.querySelectorAll<HTMLElement>('.code-block-line'))
    c.style.marginInline = '0';
  for (const c of host.querySelectorAll<HTMLElement>('.code-block-code'))
    if (c.querySelector('.code-block-line')) c.style.paddingInline = '0';
  for (const l of host.querySelectorAll<HTMLElement>('.code-block-line')) {
    const block = l.closest('.code-block')!,
      nums = block.classList.contains('has-line-numbers'),
      diff = block.classList.contains('has-diff');
    const code = document.createElement('span');
    code.className = 'code';
    code.append(...l.childNodes);
    l.append(code);
    if (!nums && !diff) continue;
    const s = getComputedStyle(l),
      p = getComputedStyle(l, '::before');
    const mark = l.classList.contains('is-added')
      ? '+'
      : l.classList.contains('is-removed')
        ? '-'
        : ' ';
    const n = document.createElement('span');
    n.className = 'number';
    n.textContent = nums ? `${l.dataset.line}${diff ? ' ' + mark : ''}` : mark;
    n.style.cssText = `display:inline-block;width:${p.width};margin-inline-start:${p.marginInlineStart};margin-inline-end:${p.marginInlineEnd};color:${'var(--bulma-code-block-line-number-color)'};text-align:end;white-space:pre;font-style:normal`;
    const g = document.createElement('span');
    g.className = 'gutter';
    g.style.cssText = `position:absolute;top:0;bottom:0;left:${s.backgroundPositionX};width:1px;box-sizing:border-box;border-left:1px solid var(--bulma-code-block-gutter-border-color)`;
    l.style.position = 'relative';
    l.style.backgroundImage = 'none';
    l.setAttribute('data-kit-np', '');
    l.prepend(n);
    l.append(g);
  }
};
const size = (s: string) => (s === 'normal' ? undefined : val(s));
const SIZES = ['normal', 'small', 'medium', 'large'] as const;
const parts: Partial<KitSet> = {
  of: CodeBlock,
  width: 620,
  act,
  text: { title: '.code-block-title', language: '.code-block-language' },
  slots: { code: '.code-block-code' },
  show: {
    hasHeader: '.code-block-header',
    hasTitle: '.code-block-title',
    showLanguage: '.code-block-language',
    hasActions: {
      sel: el =>
        el.querySelector('.code-block-actions > .button:not([data-kit-raw])'),
      def: false,
    },
    showWrapToggle: { sel: '.code-block-actions > [aria-pressed]', def: false },
    showCopyButton:
      '.code-block-actions > .button:last-child:not([aria-pressed])',
  },
};
const common = {
  language: 'tsx',
  title: 'SaveDraft.tsx',
  highlighter: colored,
  showWrapToggle: true,
};
const coded: KitSet['code'] = (v, p) => {
  const header = p.on('hasHeader');
  p.none('code');
  return {
    code: () => {},
    language: p.text('language'),
    title: header && p.on('hasTitle') ? p.text('title') : undefined,
    showLanguage: header && p.on('showLanguage'),
    actions: header && p.on('hasActions') ? () => {} : undefined,
    showWrapToggle: header && p.on('showWrapToggle'),
    showCopyButton: header && p.on('showCopyButton'),
    open: undefined,
    defaultOpen: v.open === 'true',
  };
};
export default kit({
  name: 'CodeBlock',
  group: 'Components',
  sets: [
    {
      ...parts,
      name: 'Components/CodeBlock',
      code: coded,
      when: p => !p.isCollapsible,
      description:
        'A block of code under a header with its name, its language and a copy button.',
      axes: {
        size: SIZES,
        showLineNumbers: ['false', 'true'],
        isStreaming: ['false', 'true'],
        state: ['default', 'focused'],
      },
      render: v => (
        <CodeBlock
          {...common}
          code={SAVE}
          size={size(v.size)}
          showLineNumbers={v.showLineNumbers === 'true'}
          isStreaming={v.isStreaming === 'true'}
          actions={
            <Button size="small" color="link" isLight>
              Run
            </Button>
          }
        />
      ),
      force: v =>
        v.state === 'focused'
          ? { '.code-block-body': ['focus-visible'] }
          : undefined,
      toVariant: () => ({ state: 'default' }),
    },
    {
      ...parts,
      name: 'Components/CodeBlock/Collapsible',
      code: coded,
      when: p => !!p.isCollapsible,
      description:
        'Long code cut off at `maxHeight`, with a button that shows the rest: `isCollapsible`.',
      axes: {
        size: SIZES,
        showLineNumbers: ['false', 'true'],
        open: ['false', 'true'],
      },
      render: v => (
        <CodeBlock
          {...common}
          code={LONG}
          isCollapsible
          maxHeight={
            ({ small: 111, medium: 184, large: 221 } as any)[v.size] ?? 148
          }
          open={v.open === 'true'}
          size={size(v.size)}
          showLineNumbers={v.showLineNumbers === 'true'}
          actions={
            <Button size="small" color="link" isLight>
              Run
            </Button>
          }
        />
      ),
      toVariant: (_, el) => ({
        open: String(!el.classList.contains('is-collapsed')),
      }),
    },
    {
      name: 'Components/CodeBlock/Line',
      code: 'CodeBlock draws each line of `code`. `highlightLines`, `addedLines` and `removedLines` mark them.',
      description:
        'One line of code, to add to the `code` slot of a CodeBlock. A context line is an unchanged line of a diff.',
      width: 620,
      act: (h, v) => {
        act(h, v);
        h.querySelector<HTMLElement>('.code-block')!.style.background = 'none';
        h.querySelectorAll<HTMLElement>('.code-block-line').forEach((l, i) => {
          if (i) l.style.visibility = 'hidden';
        });
      },
      axes: {
        size: SIZES,
        showLineNumbers: ['false', 'true'],
        kind: ['default', 'highlighted', 'context', 'added', 'removed'],
      },
      render: v => (
        <CodeBlock
          code={
            v.kind === 'context'
              ? 'const total = items.length;\n+'
              : 'const total = items.length;'
          }
          language="js"
          showLanguage={false}
          showCopyButton={false}
          highlighter={plain}
          size={size(v.size)}
          startLine={4}
          showLineNumbers={v.showLineNumbers === 'true'}
          highlightLines={v.kind === 'highlighted' ? [1] : undefined}
          addedLines={
            v.kind === 'added' ? [1] : v.kind === 'context' ? [2] : undefined
          }
          removedLines={v.kind === 'removed' ? [1] : undefined}
        />
      ),
      root: h => h.querySelector('.code-block-line'),
      text: { code: '.code' },
    },
  ],
  examples: [
    {
      title: 'A command to copy',
      note: 'One line needs no numbers and no title. The language says what it is.',
      width: 620,
      act,
      render: () => (
        <CodeBlock code="npm install @allxsmith/bestax-bulma" language="bash" />
      ),
    },
    {
      title: 'What changed',
      note: 'Added and removed lines carry a marker, so color is not the only sign.',
      width: 620,
      act,
      render: () => (
        <CodeBlock
          language="js"
          title="greet.js"
          highlighter={colored}
          showLineNumbers
          removedLines={[2]}
          addedLines={[3]}
          code={
            "function greet(name) {\n  return 'Hello ' + name;\n  return ['Hello', name].join(' ');\n}"
          }
        />
      ),
    },
    {
      title: 'Lines picked out',
      note: 'Number an excerpt from where it starts in its file, and highlight the lines the text talks about.',
      width: 620,
      act,
      render: () => (
        <>
          <Paragraph mb="4">
            Pass the handler to the button, as lines 5 and 6 do.
          </Paragraph>
          <CodeBlock
            language="tsx"
            highlighter={colored}
            showLineNumbers
            startLine={4}
            highlightLines={[2, 3]}
            code={SAVE.split('\n').slice(3).join('\n')}
          />
        </>
      ),
    },
  ],
  docs: {
    summary:
      'Shows code with its language, a copy button and optional line numbers, in docs and chat replies.',
    anatomy: [
      ['header', 'The bar at the top. Turn it off with `hasHeader`.'],
      ['title', 'A file name or a caption.'],
      ['language', 'The language, as plain text.'],
      [
        'actions',
        'Your own buttons, then the wrap toggle, `showWrapToggle`, then the copy button, `showCopyButton`.',
      ],
      [
        'code',
        'A slot of lines. Duplicate a line inside it, or add CodeBlock/Line instances.',
      ],
      ['gutter', 'Line numbers, and the plus and minus of a diff.'],
    ],
    usage: [
      'Each word keeps its own color, so edit the text of a line in place, or use a CodeBlock/Line and color its words with the Semantic variables.',
      'Use the Collapsible set for code longer than a screen. Its height is `maxHeight`.',
      'In a diff, give changed lines the added or removed `kind`, and every other line the context one, so the gutters line up.',
      'bestax ships no highlighter. Developers pass one, such as Prism or Shiki, and the colors come from the kit.',
    ],
    dos: [
      'Keep lines short enough to read without scrolling sideways.',
      'Give the block a file name when readers have to find the file.',
      'Highlight the few lines the text is about.',
    ],
    donts: [
      "Don't use it for a word of code inside a sentence. Use Code.",
      "Don't put a screenshot of code in its place.",
      "Don't show a diff with color alone. Keep the plus and minus.",
    ],
    states: [
      '`isStreaming`: while code is still arriving, the copy button is held back and looks disabled.',
      'focused: while code runs past the edge, the code area takes focus so the arrow keys can scroll it.',
      '`open`: collapsed code fades out at the bottom over a "Show more" button.',
    ],
    a11y: [
      'While it overflows, the code is a tab stop named by the title or the language. While it fits, it adds no stop.',
      'Line numbers and diff markers are never copied or read out.',
      'The copy button is named "Copy code" and announces that the code was copied.',
      'The wrap toggle says whether it is on.',
      '"Show more" says whether the code is open, and keeps focus when it is pressed.',
    ],
    props: [
      'code',
      'language',
      'title',
      'showLanguage',
      'showLineNumbers',
      'startLine',
      'wrap',
      'showWrapToggle',
      'showCopyButton',
      'highlightLines',
      'addedLines',
      'removedLines',
      'maxHeight',
      'isCollapsible',
      'open',
      'highlighter',
      'isStreaming',
      'size',
      'actions',
    ],
  },
});
