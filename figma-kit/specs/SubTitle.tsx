import { Title, SubTitle, Button, Buttons } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import { room } from './_inline';
const PX: Record<string, string> = {
  '48px': '1',
  '40px': '2',
  '32px': '3',
  '24px': '4',
  '20px': '5',
  '16px': '6',
};
/** A subtitle becomes an instance when it is one plain string. */
const asDrawn = (p: any, el: Element) => {
  const s = getComputedStyle(el);
  return (
    !el.children.length &&
    /^[3-9]00$/.test(s.fontWeight) &&
    /^(start|left|center|right|end)$/.test(s.textAlign) &&
    s.fontStyle === 'normal' &&
    s.textTransform === 'none' &&
    s.display === 'block' &&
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
  name: 'SubTitle',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/SubTitle',
      of: SubTitle,
      when: (p, el) => asDrawn(p, el) && room(el),
      width: 400,
      description:
        'The lighter line that goes with a title. `size` runs from 1 to 6. With no size it looks like 5.',
      axes: {
        size: ['default', '1', '2', '3', '4', '5', '6'],
        hasSkeleton: ['false', 'true'],
      },
      render: v => (
        <SubTitle
          size={v.size === 'default' ? undefined : (v.size as '1')}
          hasSkeleton={v.hasSkeleton === 'true'}
        >
          <span>Since 1998</span>
        </SubTitle>
      ),
      text: { children: el => el.querySelector('span') ?? el },
      toVariant: (p, el) => ({
        size:
          p.size || p.textSize
            ? near(getComputedStyle(el).fontSize)
            : 'default',
        hasSkeleton: String(!!p.hasSkeleton),
      }),
    },
  ],
  examples: [
    {
      title: 'Under a title',
      note: 'The subtitle sits right under the title, about two sizes smaller.',
      render: () => (
        <div data-kit-name="heading">
          <Title size="3">Billing</Title>
          <SubTitle as="p" size="5">
            Your plan renews on March 1.
          </SubTitle>
        </div>
      ),
    },
    {
      title: 'Above a title',
      note: 'A short line that says what the title belongs to.',
      render: () => (
        <div data-kit-name="heading">
          <SubTitle as="p" size="6">
            Case study
          </SubTitle>
          <Title size="3">How a bakery sells online</Title>
        </div>
      ),
    },
    {
      title: 'Page header',
      width: 560,
      place: 'start',
      render: () => (
        <>
          <Title size="1">Plan your next trip</Title>
          <SubTitle as="p" size="4">
            Save places, share the list and travel with one plan.
          </SubTitle>
          <Buttons>
            <Button color="primary" size="medium">
              Start planning
            </Button>
          </Buttons>
        </>
      ),
    },
  ],
  docs: {
    summary:
      'The second line of a heading. It adds to a title without competing with it.',
    anatomy: [
      [
        'text',
        'The `children` property, in the regular weight and the normal text color.',
      ],
    ],
    usage: [
      'Put it right under its Title, or right above it as a short label.',
      'Pick a size about two steps smaller than the title: 1 with 3, 2 with 4, 3 with 5.',
      'Set it to fill its container so long text wraps.',
    ],
    dos: [
      'Use one subtitle for one title.',
      'Say something the title does not.',
    ],
    donts: [
      "Don't use a subtitle as body text. Use Paragraph.",
      "Don't use one without a title.",
    ],
    states: [
      '`hasSkeleton` covers the start of the text with a gray bar while the real text loads. In the browser the bar pulses.',
    ],
    a11y: [
      'A subtitle is a heading too unless developers set `as="p"`. Most subtitles should be paragraphs, so the page outline holds only real headings.',
      'Use it together with a title, so the two are read in order.',
    ],
    props: ['size', 'as', 'hasSkeleton', 'children'],
  },
});
