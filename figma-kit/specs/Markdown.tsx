import { Markdown } from '@allxsmith/bestax-ai';
import { kit, val } from 'kit';
const PHOTO = '/img/carousel/carousel-banner-1.jpg';
const BLOCKS: Record<string, string> = {
  paragraph:
    'Start with the trail closest to town. It is short, shaded and easy to follow.',
  'inline styles':
    'Plan about **a pound a day** of _light_ food, not ~~two~~. The [packing guide](https://example.com/guide) has the full list.',
  'inline code': 'Run `pnpm add` first, then import the styles.',
  'heading 1': '# Planning a weekend hike',
  'heading 2': '## Planning a weekend hike',
  'heading 3': '### Planning a weekend hike',
  'heading 4': '#### Planning a weekend hike',
  'heading 5': '##### Planning a weekend hike',
  'heading 6': '###### Planning a weekend hike',
  'bullet list':
    '- Oats and dried fruit for breakfast\n- Wraps, cheese and nuts for lunch\n  - Skip anything that melts\n- A dehydrated meal for dinner',
  'numbered list':
    '1. Check the weather the night before\n2. Tell someone where you are going\n3. Start before nine',
  'task list': '- [x] Book the campsite\n- [x] Borrow a stove\n- [ ] Buy food',
  quote:
    '> Start with the trail closest to town. It is short, shaded and easy to follow.',
  code: '```bash\npnpm add @allxsmith/bestax-ai\n```',
  table:
    '| Item | Weight | Shared |\n| :--- | ---: | :---: |\n| Tent | 1.9 kg | Yes |\n| Stove | 0.4 kg | Yes |\n| Sleeping bag | 1.1 kg | No |',
  divider: '---',
  image: `![A nebula in deep space](${PHOTO})`,
  'image as link': `![A nebula in deep space](${PHOTO})`,
  'html as text': 'Raw HTML shows as written: <b>not bold</b>.',
  streaming:
    'Start with the trail closest to town. It is short, shaded and easy to follow.',
};
const REPLY = `## Packing for two nights

Plan about **a pound a day** of light food that keeps, and carry two litres of water. The [packing guide](https://example.com/guide) has the full list.

1. Oats and dried fruit for breakfast
2. Wraps, cheese and nuts for lunch
3. A dehydrated meal for dinner

> Turn back at the time you set before you started, wherever you are.
`;
const render = (b: string) => (
  <Markdown
    content={BLOCKS[b]}
    topHeadingAs="h1"
    isStreaming={b === 'streaming'}
    showCaret={b === 'streaming'}
    showImages={b === 'image'}
  />
);
/** Draws these parts as plain layers: their kit component has no property for what is inside them here. */
const raw = (sel: string) => (h: Element) =>
  h.querySelectorAll(sel).forEach(e => e.setAttribute('data-kit-raw', ''));
const PLAIN = '.code-block .button, .table-container, table';
/** The code slot of a CodeBlock has no padding of its own, so plain code brings it. */
const act = (h: Element) => {
  raw(PLAIN)(h);
  for (const c of h.querySelectorAll<HTMLElement>('.code-block-code')) {
    const b = document.createElement('span');
    b.style.cssText = `display:block;padding-inline:${getComputedStyle(c).paddingLeft}`;
    b.dataset.kitName = 'code';
    b.append(...c.childNodes);
    c.append(b);
    c.style.paddingInline = '0';
  }
};
const own = (r: Element) =>
  r.matches('.content') ? r : r.querySelector('.content');
export default kit({
  name: 'Markdown',
  group: 'AI kit',
  sets: [
    {
      name: 'AI/Markdown/Block',
      code: 'Markdown draws it from `content`.',
      description:
        'Every block a reply can hold. Put these in the children slot of AI/Markdown.',
      axes: { block: Object.keys(BLOCKS) },
      cols: 'none',
      gap: 40,
      width: 640,
      render: v => render(v.block),
      act,
      text: {
        content: r =>
          /^Start with/.test(r.textContent ?? '') ? r.querySelector('p') : null,
        heading: 'h1, h2, h3, h4, h5, h6',
      },
    },
    {
      name: 'AI/Markdown',
      code: (_v, p) => ({ content: () => {}, ...p.none('children') }),
      of: Markdown,
      at: '.content',
      description: 'A reply, rendered from markdown.',
      axes: { size: ['normal', 'small', 'medium', 'large'] },
      cols: 'size',
      width: 640,
      render: v => (
        <div className="markdown">
          <Markdown
            content={REPLY}
            size={v.size === 'normal' ? undefined : val(v.size)}
          />
        </div>
      ),
      slots: { children: own },
    },
  ],
  examples: [
    {
      title: 'A reply with a table and a checklist',
      width: 900,
      place: 'start',
      act,
      render: () => (
        <Markdown
          topHeadingAs="h3"
          content={
            '# Gear for the weekend\n\nSplit the shared things between you, so nobody carries more than **eight kilos**.\n\n| Item | Weight | Who |\n| :--- | ---: | :--- |\n| Tent | 1.9 kg | Mara |\n| Stove and gas | 0.7 kg | Theo |\n| First aid kit | 0.3 kg | Mara |\n\n- [x] Book the campsite\n- [ ] Buy gas'
          }
        />
      ),
    },
    {
      title: 'A reply with code',
      width: 900,
      act,
      render: () => (
        <Markdown
          content={
            'Install the package, then import it where you need it:\n\n```tsx\nimport { Markdown } from "@allxsmith/bestax-ai";\n\n<Markdown content={reply} />\n```\n\nThe stylesheet goes in once, at the top of your app.'
          }
        />
      ),
    },
  ],
  docs: {
    summary: "Renders a model's reply, written in markdown, as it streams in.",
    anatomy: [
      [
        'text',
        'Paragraphs with bold, italic, struck-through and linked text and inline code.',
      ],
      [
        'headings',
        'Six levels. `topHeadingAs` sets which one a single # becomes.',
      ],
      ['lists', 'Bulleted, numbered and task lists.'],
      [
        'quote, code, table, divider',
        'Drawn with Content, CodeBlock and Table.',
      ],
      [
        'image',
        'Off by default. An image then shows as a link with its description.',
      ],
      ['caret', 'Marks the end of the text while a reply arrives.'],
    ],
    usage: [
      'Place AI/Markdown and fill its slot with blocks from AI/Markdown/Block, in the order a reply would have them.',
      "Use AI/Markdown inside a ChatEntry for the assistant's words.",
      'Design with the lengths a model really writes: a few paragraphs, a list, sometimes a long code block.',
    ],
    dos: [
      'Plan for a reply that is still arriving. Use the streaming block for it.',
      'Leave room for wide tables, which scroll inside the reply.',
    ],
    donts: [
      "Don't design a block a model can't write in markdown. Build it as a component of its own.",
    ],
    states: [
      'streaming is `isStreaming` with `showCaret`. Half-written markup waits until it is whole, so no stray symbols show.',
      'The sizes are the ones Content has.',
    ],
    a11y: [
      "A # heading becomes an h2 by default, below the page's own title, and `topHeadingAs` moves every level together.",
      'Links are underlined, so they are told apart by more than color.',
      'Each task list checkbox is disabled, shows its state and is named by its text.',
      'The caret is decoration and does not blink.',
    ],
    props: [
      'content',
      'isStreaming',
      'topHeadingAs',
      'showImages',
      'showCaret',
      'size',
      'linkTarget',
      'codeBlockProps',
      'highlighter',
    ],
  },
});
