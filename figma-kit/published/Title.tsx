import {
  Title,
  SubTitle,
  Box,
  Button,
  Buttons,
  Paragraph,
} from '@allxsmith/bestax-bulma';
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
/** A title becomes an instance when it is one plain string. */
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
  name: 'Title',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/Title',
      code: () => ({ mb: undefined }),
      of: Title,
      when: (p, el) => asDrawn(p, el) && room(el),
      width: 400,
      description:
        'A heading. `size` runs from 1, the largest, to 6. With no size it looks like 3.',
      axes: {
        size: ['default', '1', '2', '3', '4', '5', '6'],
        isSpaced: ['false', 'true'],
        hasSkeleton: ['false', 'true'],
      },
      render: v => {
        const t = (
          <Title
            size={v.size === 'default' ? undefined : (v.size as '1')}
            isSpaced={v.isSpaced === 'true'}
            hasSkeleton={v.hasSkeleton === 'true'}
            mb={v.isSpaced === 'true' ? '0' : undefined}
          >
            <span>Our story</span>
          </Title>
        );
        return v.isSpaced === 'true' ? (
          <div
            data-kit-name="spaced"
            style={{ paddingBottom: 'var(--bulma-block-spacing)' }}
          >
            {t}
          </div>
        ) : (
          t
        );
      },
      text: { children: el => el.querySelector('span') ?? el },
      // the space under a spaced title is already between the parts when it is found inside something else
      toVariant: (p, el) => ({
        size:
          p.size || p.textSize
            ? near(getComputedStyle(el).fontSize)
            : 'default',
        isSpaced: 'false',
        hasSkeleton: String(!!p.hasSkeleton),
      }),
    },
  ],
  examples: [
    {
      title: 'Page header',
      note: 'A title, a subtitle right under it and the actions for the page.',
      width: 560,
      place: 'start',
      render: () => (
        <>
          <Title size="2">Team members</Title>
          <SubTitle as="p" size="5">
            Invite people and choose what they can change.
          </SubTitle>
          <Buttons>
            <Button color="primary">Invite people</Button>
            <Button>Export list</Button>
          </Buttons>
        </>
      ),
    },
    {
      title: 'Spaced title',
      note: '`isSpaced` keeps the normal block space between a title and its subtitle.',
      render: () => (
        <div data-kit-name="heading">
          <Title size="3" isSpaced>
            Spring release
          </Title>
          <SubTitle as="p" size="5">
            What changed and what to check first.
          </SubTitle>
        </div>
      ),
    },
    {
      title: 'Section in a box',
      render: () => (
        <Box>
          <Title as="h2" size="5">
            Weekly summary
          </Title>
          <Paragraph>
            Every Monday we email you what your team finished and what is due
            next.
          </Paragraph>
        </Box>
      ),
    },
  ],
  docs: {
    summary: 'The heading of a page, a section or a card, in six sizes.',
    anatomy: [
      [
        'text',
        'The `children` property. It wraps when the title is narrower than its text.',
      ],
      [
        'space below',
        'With `isSpaced` on, 24 pixels under the text. Otherwise a subtitle sits right under it.',
      ],
    ],
    usage: [
      'Use size 1 or 2 for a page, 3 or 4 for a section, 5 or 6 for a card or a panel.',
      'Set the title to fill its container so long text wraps.',
      'Follow a title with a SubTitle about two sizes smaller.',
      'For a centered title, change the alignment of the text layer. In code that is `textAlign="centered"`.',
      'For a color other than the default, bind the text fill to a color variable. In code that is `textColor`.',
    ],
    dos: [
      'Keep the sizes in order down the page, so the biggest title names the page.',
      'Write titles in sentence case and keep them short.',
    ],
    donts: [
      "Don't pick a size only to make text louder. Use Paragraph with `textWeight`.",
      "Don't put a period at the end of a title.",
    ],
    states: [
      '`hasSkeleton` covers the start of the text with a gray bar while the real title loads. In the browser the bar pulses.',
    ],
    a11y: [
      'A title is a real heading, so people who use a screen reader jump between titles. Give each one the level the page needs.',
      '`size` sets the heading level as well as the look. When the two should differ, developers set the level with `as` and the size with `textSize`.',
      'With `as="p"` it looks like a title but is a paragraph, which is right for big text that is not a heading.',
    ],
    props: ['size', 'isSpaced', 'as', 'hasSkeleton', 'children'],
  },
});
