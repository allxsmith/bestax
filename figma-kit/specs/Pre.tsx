import { Pre, Code, Paragraph, Box, Title } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
const asDrawn = (p: any, el: Element) => {
  const s = getComputedStyle(el);
  return (
    !p.bgColor &&
    !p.textColor &&
    s.fontSize === '14px' &&
    s.paddingTop === '20px' &&
    (!el.children.length ||
      (el.children.length === 1 &&
        el.firstElementChild!.tagName === 'CODE' &&
        !el.firstElementChild!.children.length))
  );
};
const SAMPLE =
  'pnpm create bestax@latest my-app\ncd my-app\npnpm install\npnpm dev';
export default kit({
  name: 'Pre',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/Pre',
      code: () => ({ tabIndex: undefined }),
      of: Pre,
      when: asDrawn,
      description:
        'Text that keeps its line breaks and spaces, in the code font.',
      width: 400,
      gap: 40,
      axes: { state: ['default', 'focused'] },
      render: v => (
        <Pre tabIndex={v.state === 'focused' ? 0 : undefined}>
          <Code>{SAMPLE}</Code>
        </Pre>
      ),
      force: v => ({
        ':root': v.state === 'focused' ? ['focus', 'focus-visible'] : [],
      }),
      text: { children: el => el.querySelector('code') ?? el },
      toVariant: () => ({ state: 'default' }),
    },
  ],
  examples: [
    {
      title: 'Commands to copy',
      width: 520,
      render: () => (
        <div>
          <Paragraph mb="3">Start a new project:</Paragraph>
          <Pre>
            <Code>
              {'pnpm create bestax@latest my-app\ncd my-app\npnpm install'}
            </Code>
          </Pre>
        </div>
      ),
    },
    {
      title: 'A settings file',
      width: 520,
      render: () => (
        <Box>
          <Title as="h3" size="6" mb="3">
            bestax.config.json
          </Title>
          <Pre>
            <Code>{'{\n  "theme": "light",\n  "density": "compact"\n}'}</Code>
          </Pre>
        </Box>
      ),
    },
  ],
  docs: {
    summary:
      'A block of text that keeps every line break and space. It is mostly used for code.',
    anatomy: [
      ['text', 'The `children` property, in the code font.'],
      [
        'surface',
        'A soft fill with 20 pixels above and below and 24 at the sides.',
      ],
      ['focus-ring', 'The ring inside the edge, while the block has focus.'],
    ],
    usage: [
      'Set the width. The block grows with the number of lines.',
      'A long line does not wrap. In the browser the block scrolls sideways.',
      'For colored code, a file name or a copy button, use CodeBlock.',
      'For a few characters inside a sentence, use Code.',
    ],
    dos: [
      'Say what the block is in the text before it.',
      'Keep lines short enough to read on a phone.',
    ],
    donts: ["Don't use it for prose. The lines do not wrap."],
    states: [
      'focused shows when people reach a block whose lines are too long with the Tab key. Arrow keys then scroll it. A block that fits takes no focus.',
    ],
    a11y: [
      'A block that scrolls is a stop for the Tab key and shows a focus ring.',
      'Give a scrolling block a name so screen readers can say what it is.',
    ],
  },
});
