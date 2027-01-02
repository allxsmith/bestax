import { Code, Paragraph, Box, Title } from '@allxsmith/bestax-bulma';
import { kit, val } from 'kit';
const PX: Record<string, string> = {
  '14px': 'default',
  '12px': '7',
  '16px': '6',
  '20px': '5',
  '24px': '4',
};
const asDrawn = (p: any, el: Element) => {
  const s = getComputedStyle(el);
  return (
    !el.children.length &&
    !el.closest('pre') &&
    s.fontSize in PX &&
    s.fontWeight === '400' &&
    s.display === 'inline' &&
    !p.bgColor &&
    el.getClientRects().length === 1
  );
};
export default kit({
  name: 'Code',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/Code',
      of: Code,
      when: asDrawn,
      description: 'A short piece of code inside text.',
      gap: 32,
      axes: { textSize: ['default', '7', '6', '5', '4'] },
      render: v => <Code textSize={val(v.textSize)}>npm start</Code>,
      text: { children: ':root' },
      toVariant: (p, el) => ({ textSize: PX[getComputedStyle(el).fontSize] }),
    },
  ],
  examples: [
    {
      title: 'In a sentence',
      render: () => (
        <Paragraph>
          Run <Code>pnpm install</Code> once.
        </Paragraph>
      ),
    },
    {
      title: 'A setting and its value',
      render: () => (
        <Box>
          <Title as="h3" size="6" mb="2">
            Time zone
          </Title>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Code>TZ</Code>
            <Paragraph>Europe/Lisbon</Paragraph>
          </div>
        </Box>
      ),
    },
  ],
  docs: {
    summary:
      'Sets a command, a file name or a value apart from the sentence it is in.',
    anatomy: [
      ['text', 'The `children` property, in the code font.'],
      ['surface', 'A soft fill with round corners.'],
    ],
    usage: [
      'With `textSize` at default the text is a little smaller than the sentence around it, 14 pixels next to 16.',
      'Put it beside the text in a row with a gap of 4 pixels.',
      'For several lines use Pre, or CodeBlock when it needs a copy button.',
      'For a key people press, use Kbd.',
    ],
    dos: ['Use it for exact text: commands, file names, settings, values.'],
    donts: ["Don't use it to make ordinary words stand out."],
    a11y: [
      'Screen readers may not say that the text is code, so say what it is in the sentence.',
    ],
  },
});
