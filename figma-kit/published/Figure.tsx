import { Figure, Image, Pre, Code, Box } from '@allxsmith/bestax-bulma';
import { kit, val } from 'kit';
import type { ReactNode } from 'react';
const AL: Record<string, string> = {
  start: 'default',
  left: 'default',
  center: 'centered',
  right: 'right',
  end: 'right',
};
const PX: Record<string, string> = { '16px': 'default', '12px': '7' };
/** A figure becomes an instance when its content sits in one wrapper, with or without a caption under it. */
const asDrawn = (p: any, el: Element) => {
  const s = getComputedStyle(el);
  return (
    !!el.querySelector(':scope > [data-kit-slot]') &&
    s.backgroundColor === 'rgba(0, 0, 0, 0)' &&
    parseFloat(s.paddingTop) + parseFloat(s.paddingLeft) === 0
  );
};
const Slot = ({ children }: { children: ReactNode }) => (
  <div data-kit-slot="" data-kit-name="children">
    {children}
  </div>
);
export default kit({
  name: 'Figure',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/Figure/Caption',
      of: Figure.Caption,
      when: (p, el) => {
        const s = getComputedStyle(el);
        return (
          !el.children.length &&
          s.fontSize in PX &&
          s.backgroundColor === 'rgba(0, 0, 0, 0)' &&
          s.fontStyle === 'normal'
        );
      },
      description: 'The line of text that goes with a figure.',
      width: 320,
      gap: 32,
      axes: {
        textAlign: ['default', 'centered', 'right'],
        textSize: ['default', '7'],
      },
      render: v => (
        <Figure>
          <Figure.Caption
            textAlign={val(v.textAlign)}
            textSize={val(v.textSize)}
          >
            <span>The harbor at dawn</span>
          </Figure.Caption>
        </Figure>
      ),
      root: h => h.querySelector('figcaption'),
      text: { children: el => el.querySelector('span') ?? el },
      toVariant: (p, el) => {
        const s = getComputedStyle(el);
        return { textAlign: AL[s.textAlign], textSize: PX[s.fontSize] };
      },
    },
    {
      name: 'Elements/Figure',
      code: (_v, p) => ({
        children: (
          <>
            {p.slot('children')}
            {p.on('hasCaption') && (
              <Figure.Caption mt="2">{p.text('caption')}</Figure.Caption>
            )}
          </>
        ),
      }),
      of: Figure,
      when: asDrawn,
      description:
        'A picture, a chart or a piece of code with an optional caption.',
      width: 320,
      gap: 32,
      axes: { textAlign: ['default', 'centered', 'right'] },
      render: v => (
        <Figure textAlign={val(v.textAlign)}>
          <Slot>
            <div
              data-kit-name="picture"
              style={{
                height: 180,
                background: 'var(--bulma-background-active)',
              }}
            />
          </Slot>
          <div data-kit-raw="">
            <Figure.Caption mt="2">
              <span>The harbor at dawn</span>
            </Figure.Caption>
          </div>
        </Figure>
      ),
      slots: { children: el => el.querySelector(':scope > [data-kit-slot]') },
      text: {
        caption: el =>
          el.querySelector('figcaption span') ?? el.querySelector('figcaption'),
      },
      show: { hasCaption: { sel: 'figcaption', def: true } },
      toVariant: (p, el) => ({
        textAlign:
          AL[getComputedStyle(el.querySelector('figcaption') ?? el).textAlign],
      }),
    },
  ],
  examples: [
    {
      title: 'A picture with a caption',
      render: () => (
        <Figure>
          <Slot>
            <Image
              size="3by2"
              src="/img/carousel/carousel-banner-3-3by2.jpg"
              alt="Stars over a row of dark hills just after sunset"
            />
          </Slot>
          <Figure.Caption mt="2">
            The hills north of the trailhead, just after sunset.
          </Figure.Caption>
        </Figure>
      ),
    },
    {
      title: 'A small caption in the middle',
      render: () => (
        <Figure textAlign="centered">
          <Slot>
            <Box mb="0" p="4">
              <Image
                size="16by9"
                src="/img/carousel/carousel-banner-3-3by2.jpg"
                alt="A night sky"
              />
            </Box>
          </Slot>
          <Figure.Caption textSize="7" mt="2">
            Figure 1. Sky at 9 in the evening.
          </Figure.Caption>
        </Figure>
      ),
    },
    {
      title: 'A piece of code',
      render: () => (
        <Figure>
          <Slot>
            <Pre>
              <Code>{'pnpm add @allxsmith/bestax-bulma'}</Code>
            </Pre>
          </Slot>
          <Figure.Caption mt="2">
            Adds the library to your project.
          </Figure.Caption>
        </Figure>
      ),
    },
  ],
  docs: {
    summary:
      'Keeps a picture, a chart or a piece of code together with its caption.',
    anatomy: [
      ['children', 'The slot for the picture or other content.'],
      ['caption', 'The text under it. Turn it off with `hasCaption`.'],
    ],
    usage: [
      'Set the figure to fill its column. The content in the slot fills the figure.',
      'Keep 8 pixels between the content and the caption. In code that is `mt` on the caption.',
      '`textAlign` moves the caption and any text in the slot.',
      'Figure/Caption is the caption alone, for a figure you build by hand. It also comes in size 7.',
    ],
    dos: [
      'Use the caption for what the picture does not say: where, when, the source.',
    ],
    donts: [
      "Don't repeat the alt text in the caption.",
      "Don't use a figure for a picture that is only decoration. Use Image.",
    ],
    a11y: [
      'The picture inside still needs its own alt text.',
      'Screen readers connect the caption with the figure.',
    ],
  },
});
