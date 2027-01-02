import { Paragraph, Strong, Link, Box } from '@allxsmith/bestax-bulma';
import { kit, val } from 'kit';
import { room } from './_inline';
const PX: Record<string, string> = {
  '48px': '1',
  '40px': '2',
  '32px': '3',
  '24px': '4',
  '20px': '5',
  '16px': '6',
  '12px': '7',
};
const W: Record<string, string> = {
  400: 'default',
  500: 'medium',
  600: 'semibold',
  700: 'bold',
};
/** A paragraph becomes an instance when it is one plain string. With a link or bold words in it, it is drawn as rich text. */
const asDrawn = (p: any, el: Element) => {
  const s = getComputedStyle(el);
  return (
    !el.children.length &&
    /^[3-9]00$/.test(s.fontWeight) &&
    (!(s.fontSize in PX) ||
      Math.abs(parseFloat(s.lineHeight) / parseFloat(s.fontSize) - 1.5) <
        0.02) &&
    /^(start|left|center|right|end)$/.test(s.textAlign) &&
    s.fontStyle === 'normal' &&
    s.textTransform === 'none' &&
    s.textDecorationLine === 'none' &&
    s.display === 'block' &&
    s.whiteSpace === 'normal' &&
    s.letterSpacing === 'normal' &&
    s.backgroundColor === 'rgba(0, 0, 0, 0)' &&
    /^Inter/i.test(s.fontFamily.replace(/"/g, '')) &&
    parseFloat(s.paddingLeft) +
      parseFloat(s.paddingTop) +
      parseFloat(s.paddingBottom) ===
      0
  );
};
/** The size in the list nearest to what the browser shows. Any other size, weight or alignment is set on the instance. */
const near = (fs: string) =>
  PX[fs] ??
  Object.entries(PX).sort(
    (a, b) =>
      Math.abs(parseFloat(a[0]) - parseFloat(fs)) -
      Math.abs(parseFloat(b[0]) - parseFloat(fs))
  )[0][1];
export default kit({
  name: 'Paragraph',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/Paragraph',
      of: Paragraph,
      when: (p, el) => asDrawn(p, el) && room(el),
      width: 320,
      description: 'Body text. Without a `textSize` it is 16 pixels.',
      axes: {
        textSize: ['default', '1', '2', '3', '4', '5', '6', '7'],
        textWeight: ['default', 'medium', 'semibold', 'bold'],
      },
      render: v => (
        <Paragraph textSize={val(v.textSize)} textWeight={val(v.textWeight)}>
          <span>One idea, told in a few plain sentences.</span>
        </Paragraph>
      ),
      text: { children: el => el.querySelector('span') ?? el },
      toVariant: (p, el) => {
        const s = getComputedStyle(el);
        return {
          textSize:
            p.textSize || s.fontSize !== '16px' ? near(s.fontSize) : 'default',
          textWeight: W[s.fontWeight] ?? 'default',
        };
      },
    },
  ],
  examples: [
    {
      title: 'Body text',
      note: 'Bold words and links are styled inside the text.',
      render: () => (
        <div data-kit-name="text">
          <Paragraph mb="4">
            Your trial ends on <Strong>Friday</Strong>. Pick a plan before then
            and nothing changes for your team.
          </Paragraph>
          <Paragraph>
            Not ready yet?{' '}
            <Link href="#" textTransform="underlined">
              Ask for another week
            </Link>
            .
          </Paragraph>
        </div>
      ),
    },
    {
      title: 'Lead and note',
      note: 'A larger opening line, and a small gray note under the text.',
      render: () => (
        <Box>
          <Paragraph textSize="5" mb="3">
            Share your calendar with anyone, even people outside your team.
          </Paragraph>
          <Paragraph mb="3">
            They see only the times you choose. You can stop sharing whenever
            you like.
          </Paragraph>
          <Paragraph textSize="7" textColor="grey">
            Changes can take a minute to show.
          </Paragraph>
        </Box>
      ),
    },
  ],
  docs: {
    summary: 'A block of body text.',
    anatomy: [['text', 'The `children` property.']],
    usage: [
      'Leave `textSize` at default for body text. Use 5 for an opening line and 7 for a note.',
      'Set the paragraph to fill its container so it wraps, and keep lines under about 75 characters.',
      'Select words in the text layer to make them bold or a link. In code those are Strong and Link.',
      'For a centered paragraph, change the alignment of the text layer. In code that is `textAlign="centered"`.',
      'For a quieter note, bind the text fill to text/text-weak.',
    ],
    dos: [
      'Keep each paragraph to one idea.',
      'Leave space between paragraphs, 16 or 24 pixels.',
    ],
    donts: [
      "Don't use a large bold paragraph as a heading. Use Title, which screen readers can find.",
      "Don't center text that runs longer than three lines.",
    ],
    a11y: [
      'Each block of text is its own paragraph, so a screen reader can move from one to the next.',
      'Keep enough contrast between the text and its background.',
      'Paragraphs come under headings that follow the order of the page.',
    ],
    props: ['children', 'textColor', 'bgColor'],
  },
});
