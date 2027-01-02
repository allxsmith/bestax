import { Image, Box, Title, Paragraph } from '@allxsmith/bestax-bulma';
import { kit, val } from 'kit';
const FIXED = ['16x16', '24x24', '32x32', '48x48', '64x64', '96x96', '128x128'],
  RATIO = [
    'square',
    '1by1',
    '5by4',
    '4by3',
    '3by2',
    '5by3',
    '16by9',
    '2by1',
    '3by1',
    '4by5',
    '3by4',
    '2by3',
    '3by5',
    '9by16',
    '1by2',
    '1by3',
  ];
const box = (size: string): [number, number] => {
  if (size === 'default') return [160, 107];
  if (size.includes('x')) {
    const n = parseInt(size);
    return [n, n];
  }
  const [w, h] = size === 'square' ? [1, 1] : size.split('by').map(Number);
  return w >= h
    ? [160, Math.round((16000 * h) / w) / 100]
    : [Math.round((16000 * w) / h) / 100, 160];
};
/** An instance is drawn at the size the browser gave it. Its picture goes into the flow, where it fills the slot once. */
const asDrawn = (p: any, el: Element) => {
  const s = getComputedStyle(el),
    img = el.querySelector(':scope > img');
  if (
    parseFloat(s.borderTopLeftRadius) ||
    parseFloat(s.borderTopWidth) ||
    s.boxShadow !== 'none' ||
    s.position === 'absolute' ||
    el.children.length > 1 ||
    (img &&
      ![0, 9999].includes(
        parseFloat(getComputedStyle(img).borderTopLeftRadius)
      ))
  )
    return false;
  const r = el.getBoundingClientRect();
  if (r.width < 1 || r.height < 1) return false;
  (el as HTMLElement).style.height = r.height + 'px';
  const k = el.firstElementChild as HTMLElement | null;
  if (k && getComputedStyle(k).position === 'absolute') {
    k.style.position = 'static';
    k.style.width = '100%';
    k.style.height = r.height + 'px';
  }
  return true;
};
export default kit({
  name: 'Image',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/Image',
      code: (v, p) => (
        <Image
          src={(() => {}) as any}
          alt={(() => {}) as any}
          size={val(v.size)}
          isRounded={v.isRounded === 'true'}
          {...p.none('children')}
        />
      ),
      of: Image,
      when: asDrawn,
      description:
        'A frame that holds a picture at a fixed size or a ratio. Set an image fill on the picture layer.',
      width: v => box(v.size)[0],
      gap: 24,
      axes: {
        size: ['default', ...FIXED, ...RATIO],
        isRounded: ['false', 'true'],
      },
      render: v => {
        const r =
          v.isRounded === 'true' ? 'var(--bulma-radius-rounded)' : undefined;
        return (
          <Image
            size={val(v.size)}
            alt=""
            style={{
              display: 'flex',
              width: box(v.size)[0],
              height: box(v.size)[1],
            }}
          >
            <div
              data-kit-slot=""
              data-kit-name="children"
              style={{
                flex: '1 1 0',
                display: 'flex',
                borderRadius: r,
                overflow: 'hidden',
              }}
            >
              <div
                data-kit-name="picture"
                style={{
                  flex: '1 1 0',
                  background: 'var(--bulma-background-active)',
                  borderRadius: r,
                }}
              />
            </div>
          </Image>
        );
      },
      slots: {
        children: el => el.querySelector(':scope > [data-kit-slot]') ?? el,
      },
      toVariant: (p, el) => {
        const i = el.querySelector(':scope > img');
        return {
          isRounded: String(
            !!i && parseFloat(getComputedStyle(i).borderTopLeftRadius) > 999
          ),
        };
      },
    },
  ],
  examples: [
    {
      title: 'Above text',
      note: 'One ratio, here 3 by 2, keeps every picture in a row the same height.',
      render: () => (
        <Box>
          <Image
            size="3by2"
            src="/img/carousel/carousel-banner-3-3by2.jpg"
            alt="Stars over a row of dark hills just after sunset"
            mb="4"
          />
          <Title as="h3" size="5" mb="2">
            Night walk in the hills
          </Title>
          <Paragraph>
            Meet at the trailhead at eight. Bring a light and something warm.
          </Paragraph>
        </Box>
      ),
    },
    {
      title: 'Round picture beside text',
      render: () => (
        <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          <Image
            size="64x64"
            isRounded
            src="/img/carousel/carousel-banner-1-1by1.jpg"
            alt="The Milky Way"
          />
          <div>
            <Title as="h3" size="6" mb="1">
              Star map
            </Title>
            <Paragraph>Updated for this month.</Paragraph>
          </div>
        </div>
      ),
    },
  ],
  docs: {
    summary:
      'A frame for a picture, at a fixed size or a ratio, so the page does not jump while it loads.',
    anatomy: [
      ['image', 'The frame that sets the size.'],
      [
        'children',
        'The slot inside it. Put an iframe, a video or your own content here.',
      ],
      ['picture', 'The gray placeholder. Give this layer an image fill.'],
    ],
    usage: [
      'Select the picture layer and set an image fill. Fill crops it the way the browser does.',
      'Sizes such as 64x64 are fixed squares in pixels. Sizes such as 16by9 are ratios: set the width and keep the height in proportion.',
      'With `size` at default the frame takes the height of the picture itself.',
      '`isRounded` makes a square picture a circle. For a person, use Avatar.',
      'Designs at 2x need nothing here. In code `isRetina` asks for a sharper file.',
    ],
    dos: [
      'Use one ratio for all the pictures in a row or a grid.',
      'Write what the picture shows in the handoff notes, so it can go in `alt`.',
    ],
    donts: [
      "Don't put text that people need inside a picture.",
      "Don't stretch a small picture past its real size.",
    ],
    a11y: [
      'Every picture needs an `alt` that says what it shows. A picture that is only decoration gets an empty one and screen readers skip it.',
      'An embedded page needs a title. A video needs captions and sound needs a transcript.',
    ],
    props: [
      'size',
      'isRounded',
      'isRetina',
      'src',
      'alt',
      'children',
      'bgColor',
    ],
  },
});
