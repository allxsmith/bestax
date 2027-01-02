import {
  Box,
  Title,
  Paragraph,
  Button,
  Buttons,
  Tag,
} from '@allxsmith/bestax-bulma';
import { kit, val } from 'kit';
const BG = ['default', 'scheme-main-bis', 'scheme-main-ter'] as const;
const PAD: Record<string, string> = {
  '20px': 'default',
  '0px': '0',
  '12px': '3',
  '16px': '4',
  '24px': '5',
  '48px': '6',
};
/** A box becomes an instance when its padding, corners and fill are ones the component has. */
const asDrawn = (p: any, el: Element) => {
  const s = getComputedStyle(el);
  return (
    s.paddingTop in PAD &&
    [s.paddingRight, s.paddingBottom, s.paddingLeft].every(
      x => x === s.paddingTop
    ) &&
    s.borderTopLeftRadius === '12px' &&
    s.borderBottomRightRadius === '12px' &&
    parseFloat(s.borderTopWidth) + parseFloat(s.borderLeftWidth) === 0 &&
    s.position === 'static' &&
    s.overflow === 'visible' &&
    (!p.bgColor || BG.includes(p.bgColor)) &&
    !p.style?.background &&
    !p.style?.backgroundColor &&
    !el.getAttribute('class')?.includes('is-skeleton')
  );
};
export default kit({
  name: 'Box',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/Box',
      of: Box,
      when: asDrawn,
      width: 320,
      description:
        'A padded panel with rounded corners and a shadow. Put anything in the `children` slot.',
      axes: {
        bgColor: BG,
        p: ['default', '0', '3', '4', '5', '6'],
        hasShadow: ['true', 'false'],
      },
      render: v => (
        <Box
          hasShadow={v.hasShadow === 'true'}
          bgColor={val(v.bgColor)}
          p={val(v.p)}
        >
          <div data-kit-slot="">Box content</div>
        </Box>
      ),
      slots: {
        children: el => el.querySelector(':scope > [data-kit-slot]') ?? el,
      },
      toVariant: (p, el) => ({
        bgColor: p.bgColor ?? 'default',
        p: PAD[getComputedStyle(el).paddingTop],
        hasShadow: String(getComputedStyle(el).boxShadow !== 'none'),
      }),
    },
  ],
  examples: [
    {
      title: 'A setting',
      render: () => (
        <Box>
          <Title as="h3" size="6" mb="2">
            Two-step sign in
          </Title>
          <Paragraph mb="4">
            Ask for a code from your phone each time you sign in.
          </Paragraph>
          <Buttons>
            <Button color="primary" size="small">
              Turn on
            </Button>
          </Buttons>
        </Box>
      ),
    },
    {
      title: 'Without a shadow',
      note: 'A flat box on its own fill suits a page that has many of them.',
      render: () => (
        <Box hasShadow={false} bgColor="scheme-main-bis">
          <Tag color="success" isSoft>
            On track
          </Tag>
          <Title as="h3" size="5" mt="3" mb="1">
            Website refresh
          </Title>
          <Paragraph>Due March 14, with two tasks left.</Paragraph>
        </Box>
      ),
    },
  ],
  docs: {
    summary: 'A panel that groups related content and lifts it off the page.',
    anatomy: [
      ['surface', 'The fill, the 12 pixel corners and the shadow.'],
      ['children', 'The slot for the content, inside 20 pixels of padding.'],
    ],
    usage: [
      'Drop any component in the `children` slot. The box grows with it.',
      '`p` is the padding step: 0 is none, 3 is 12 pixels, 4 is 16, 5 is 24 and 6 is 48.',
      '`bgColor` has the two quiet fills for a box on a white page. For a color fill, bind the fill of the instance to a color variable.',
      'For a title bar, an image or footer actions, use Card.',
    ],
    dos: [
      'Put one subject in a box.',
      'Turn the shadow off when boxes sit close together or inside another surface.',
    ],
    donts: [
      "Don't put a shadowed box in another shadowed box.",
      "Don't make a box clickable as a whole. Put a button or a link in it.",
    ],
    a11y: [
      'The box itself says nothing to a screen reader. Give its content a title when it is a section of the page.',
      'The shadow is only for the eye. In Windows contrast themes the box gets an outline instead.',
      'Check the contrast of any text you put on a color fill.',
    ],
    props: ['hasShadow', 'bgColor', 'color', 'children'],
  },
});
