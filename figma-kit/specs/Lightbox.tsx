import {
  Lightbox,
  Loader,
  Box,
  Image,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import type { ReactNode } from 'react';
import { kit, type V } from 'kit';
const View = Lightbox as any,
  Trigger = Lightbox.Trigger as any;
const ITEMS = [
  {
    src: '/img/carousel/carousel-banner-1.jpg',
    alt: 'The Milky Way over a dark valley',
    caption: 'The Milky Way, seen from the upper camp',
  },
  {
    src: '/img/carousel/carousel-banner-2.jpg',
    alt: 'Fog between dark mountains',
    caption: 'Fog below the ridge at six in the morning',
  },
  {
    src: '/img/carousel/carousel-banner-3.jpg',
    alt: 'Stars over hills at dusk',
    caption: 'The first stars, from the cabin door',
  },
];
// The viewer is fixed to the window. Here it is fixed to this frame.
const Stage = ({ children, h = 600 }: { children: ReactNode; h?: number }) => (
  <div
    data-kit-name="screen"
    style={{
      position: 'relative',
      height: h,
      transform: 'translate(0,0)',
      overflow: 'hidden',
    }}
  >
    {children}
  </div>
);
const Spare = () => (
  <div data-spare="" style={{ position: 'absolute', visibility: 'hidden' }}>
    <Loader />
  </div>
);
const open = (p: any = {}) => (
  <View open portal={false} lockScroll={false} items={ITEMS} {...p} />
);
const until = async (ok: () => unknown) => {
  for (let i = 0; i < 60 && !ok(); i++)
    await new Promise(r => setTimeout(r, 50));
};
/** Turns the grid of the figure into a column, so the picture takes the room that is left when the frame is resized. */
const lay = async (h: HTMLElement, status: string) => {
  const q = (s: string) => h.querySelector<HTMLElement>(s)!;
  if (status === 'error') await until(() => q('.lightbox-error'));
  else await until(() => q('.lightbox-image:not(.is-loading)'));
  if (status === 'zoomed') {
    q('[aria-label="Zoom in"]').click();
    q('[aria-label="Zoom in"]').click();
    await until(() => q('.lightbox-pan'));
  }
  const box = q('.modal-content'),
    fig = q('.lightbox-figure'),
    cap = q('.lightbox-caption'),
    img = q('.lightbox-image');
  Object.assign(box.style, {
    position: 'absolute',
    left: '80px',
    right: '80px',
    top: '72px',
    bottom: '72px',
    width: 'auto',
    height: 'auto',
    maxWidth: 'none',
    display: 'flex',
    flexDirection: 'column',
  });
  Object.assign(fig.style, {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    flex: '1 1 0',
    minHeight: '0',
    width: '100%',
  });
  if (cap) {
    cap.style.flex = 'none';
    cap.setAttribute('data-kit-raw', '');
  }
  const room = document.createElement('div');
  room.setAttribute('data-room', '');
  room.setAttribute('data-kit-name', 'picture');
  room.style.cssText =
    'flex:1 1 0;min-height:0;width:100%;position:relative;display:flex;align-items:center;justify-content:center';
  fig.prepend(room);
  if (status === 'zoomed' && cap) cap.style.opacity = '0'; // the picture covers it
  if (status === 'error') {
    room.append(q('.lightbox-error'));
    return;
  }
  if (status === 'loading') {
    img.style.display = 'none';
    const l = h.querySelector('[data-spare] > *')! as HTMLElement;
    l.style.fontSize = '40px';
    room.append(l);
    return;
  }
  img.style.cssText = `position:absolute;max-width:none;max-height:none;object-fit:contain;transform:none;${status === 'zoomed' ? 'inset:-50%;width:200%;height:200%' : 'inset:0;width:100%;height:100%'}`;
  room.append(img);
};
const ACTIONS: Record<string, string> = {
  previous: 'Previous image',
  next: 'Next image',
  zoomOut: 'Zoom out',
  zoomIn: 'Zoom in',
  resetZoom: 'Reset zoom',
  panLeft: 'Pan left',
  panUp: 'Pan up',
  panDown: 'Pan down',
  panRight: 'Pan right',
};
const button =
  '.lightbox-arrow, .lightbox-toolbar .button, .lightbox-pan .button';
export default kit({
  name: 'Lightbox',
  group: 'Components',
  sets: [
    {
      name: 'Components/Lightbox/Button',
      code: 'Lightbox draws its buttons. `labels` names them.',
      of: Lightbox,
      at: button,
      ownSvg: true,
      solo: true,
      width: 960,
      board: 'component/modal/default-modal-background-background',
      description:
        'The round buttons of the viewer: the two arrows, zoom, and pan.',
      axes: {
        action: Object.keys(ACTIONS),
        state: ['default', 'hovered', 'focused', 'disabled'],
      },
      render: () => (
        <Stage>
          {open({ panButtons: true })}
          <style>
            {
              'body{background:#090a0cdb!important}.lightbox .modal-background,.lightbox .modal-content{display:none!important}'
            }
          </style>
        </Stage>
      ),
      root: h => h.querySelector('[data-it]'),
      act: async (h, v) => {
        await until(() => h.querySelector('.lightbox-image:not(.is-loading)'));
        if (/pan|Out|reset/.test(v.action)) {
          h.querySelector<HTMLElement>('[aria-label="Zoom in"]')!.click();
          await until(() => h.querySelector('.lightbox-pan'));
        }
        const b = h.querySelector(`[aria-label="${ACTIONS[v.action]}"]`)!;
        b.setAttribute('data-it', '');
        if (v.state === 'disabled') b.setAttribute('aria-disabled', 'true');
        else b.removeAttribute('aria-disabled');
      },
      force: v =>
        v.state === 'hovered'
          ? { '[data-it]': ['hover'] }
          : v.state === 'focused'
            ? { '[data-it]': ['focus', 'focus-visible'] }
            : undefined,
      toVariant: (_p: any, el: Element) => ({
        action:
          Object.keys(ACTIONS).find(
            k => ACTIONS[k] === el.getAttribute('aria-label')
          ) ?? 'next',
        state:
          el.getAttribute('aria-disabled') === 'true' ? 'disabled' : 'default',
      }),
      names: { svg: 'glyph' },
    },
    {
      name: 'Components/Lightbox/Trigger',
      of: Trigger,
      width: 240,
      description:
        'A thumbnail that opens the viewer. Put the picture in the slot.',
      axes: { state: ['default', 'focused'] },
      render: () => (
        <View items={ITEMS}>
          <Trigger index={0}>
            <div data-slot="" data-kit-name="content">
              <Image as="div" src={ITEMS[0].src} alt="" size="3by2" />
            </div>
          </Trigger>
        </View>
      ),
      force: v =>
        v.state === 'focused'
          ? { '.lightbox-trigger': ['focus', 'focus-visible'] }
          : undefined,
      toVariant: () => ({ state: 'default' }),
      slots: { children: el => el.querySelector(':scope > [data-slot]') ?? el },
    },
    {
      name: 'Components/Lightbox',
      code: (v, p) => {
        p.none(
          'progress',
          'progress counter',
          'caption',
          'hasCaption',
          'previous arrow',
          'next arrow',
          'picture'
        );
        return (
          <Lightbox
            open={(() => {}) as any}
            onOpenChange={() => {}}
            items={(() => {}) as any}
            zoomable={p.on('zoomable')}
            panButtons={p.on('panButtons') && v.status === 'zoomed'}
          />
        );
      },
      of: Lightbox,
      at: '.modal.lightbox',
      solo: true,
      width: 960,
      root: h => h.querySelector('.modal.lightbox'),
      description:
        'The viewer, over the whole screen. Resize it to the screen and change the fill of the picture.',
      axes: { status: ['loaded', 'zoomed', 'loading', 'error'] },
      render: v => (
        <Stage>
          {open({
            panButtons: true,
            items:
              v.status === 'error'
                ? [{ ...ITEMS[0], src: '/img/gone.jpg' }, ...ITEMS.slice(1)]
                : ITEMS,
          })}
          <Spare />
        </Stage>
      ),
      act: (h, v) => lay(h, v.status),
      toVariant: (_p: any, el: Element) => ({
        status: el.querySelector('.lightbox-error')
          ? 'error'
          : el.classList.contains('is-zoomed')
            ? 'zoomed'
            : el.querySelector('.lightbox-figure .loader')
              ? 'loading'
              : 'loaded',
      }),
      text: { progress: '.lightbox-progress', caption: '.lightbox-caption' },
      show: {
        'progress counter': '.lightbox-progress',
        zoomable: '.lightbox-toolbar .buttons',
        hasCaption: '.lightbox-caption',
        'previous arrow': '.lightbox-arrow.is-prev',
        'next arrow': '.lightbox-arrow.is-next',
        panButtons: '.lightbox-pan',
      },
      slots: { picture: '[data-room]' },
    },
  ],
  examples: [
    {
      title: 'A gallery',
      note: 'Each thumbnail is a trigger. Thumbnails share one shape, and the viewer shows the whole picture.',
      width: 900,
      render: () => (
        <Box>
          <Title as="h3" size="5">
            Night trips, October
          </Title>
          <View items={ITEMS}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: 12,
              }}
            >
              {ITEMS.map((p, i) => (
                <Trigger key={i} index={i}>
                  <div>
                    <img
                      src={p.src}
                      alt={p.alt}
                      style={{
                        display: 'block',
                        width: '100%',
                        aspectRatio: '3 / 2',
                        objectFit: 'cover',
                      }}
                    />
                  </div>
                </Trigger>
              ))}
            </div>
          </View>
        </Box>
      ),
    },
    {
      title: 'The viewer, open',
      note: 'It opens on the picture that was pressed.',
      width: 960,
      act: h => lay(h, 'loaded'),
      render: () => <Stage h={520}>{open({ value: 1 })}</Stage>,
    },
  ],
  docs: {
    summary: 'Shows a set of pictures one at a time, large, over the page.',
    anatomy: [
      [
        'trigger',
        'A thumbnail on the page. It opens the viewer on its own picture.',
      ],
      [
        'background',
        'Near black in light and dark. A click on it closes the viewer.',
      ],
      ['progress', 'Which picture this is, out of how many.'],
      [
        'zoom buttons',
        'Zoom out, zoom in and back to fit. `zoomable` turns them off.',
      ],
      ['close', 'At the top right.'],
      ['arrows', 'The picture before and the one after.'],
      [
        'caption',
        'Under the picture, at most 40 em wide. Turn it off for a picture without one.',
      ],
      [
        'pan buttons',
        'Four buttons that move a zoomed picture. In code they are off until you set `panButtons`.',
      ],
    ],
    usage: [
      'Build the page from Trigger, and draw the viewer once, over a whole screen.',
      'To change the picture, replace what is in the picture slot, or change the fill of the picture layer.',
      'One picture needs no arrows and no progress. Turn them off.',
      'After the last picture comes the first. With `repeat` off, the arrow at the end is disabled.',
      'For pictures that stay in the page, use Carousel.',
    ],
    dos: [
      'Turn on `panButtons` wherever people zoom, such as maps, plans and products.',
      'Write captions that add something the picture does not show.',
    ],
    donts: [
      "Don't put prices, buttons or anything people must read only in the viewer.",
      "Don't crop the picture in the viewer.",
    ],
    states: [
      '`status` loaded is the picture, fitted to the room.',
      'zoomed adds the pan buttons, and the picture can be dragged.',
      'loading shows a ring when the picture is slow.',
      'error says so, gives the text of the picture, and has a button to try again.',
      'A button that can go no further is disabled, at 40 percent.',
    ],
    a11y: [
      'It is a modal dialog. Focus goes to the close button, Tab stays inside, and Escape closes it.',
      'When it closes, focus goes back to the thumbnail.',
      'Every picture needs an alt text. It names the thumbnail, and is read after each move: Image 2 of 3, and then the text.',
      'The arrow keys move between pictures, and move a zoomed one. Plus, minus and 0 zoom.',
      'White text and icons pass 4.5:1 on the background.',
      'The fades and the zoom movement stop for people who ask for less motion.',
    ],
    props: [
      'items',
      'children',
      'open',
      'value',
      'repeat',
      'zoomable',
      'maxZoom',
      'panButtons',
      'closeOnEscape',
      'closeOnClickOutside',
      'labels',
    ],
  },
});
