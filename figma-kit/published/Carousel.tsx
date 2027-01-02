import {
  Avatar,
  Box,
  Carousel,
  CarouselItem,
  Paragraph,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import type { ComponentProps, ReactNode } from 'react';
import { kit, type V } from 'kit';
type P = Omit<ComponentProps<typeof Carousel>, 'children'>;
// A picture holds still: no copies for the loop, and the track at its start. The parts keep their desktop size on a narrow board.
const css =
  '.carousel-item[aria-hidden=true]{display:none}.carousel-slides{transform:none!important}[data-part] .carousel-indicator{background:none!important}[data-off],[data-part] .indicator-item:not([data-it]){visibility:hidden}body:has([data-part]){background:var(--bulma-border-hover)!important}[data-part] .carousel{--bulma-carousel-arrow-size-mobile:48px;--bulma-carousel-arrow-icon-size-mobile:24px;--bulma-carousel-arrow-offset-mobile:1rem;--bulma-carousel-indicator-size-mobile:10px;--bulma-carousel-indicator-line-width-mobile:30px;--bulma-carousel-indicator-line-height-mobile:4px;--bulma-carousel-indicator-bar-width-mobile:24px;--bulma-carousel-indicator-bar-height-mobile:6px}';
const Still = ({ children }: { children: ReactNode }) => (
  <>
    {children}
    <style>{css}</style>
  </>
);
const photo = (n: number, h: number, alt: string) => (
  <CarouselItem key={n}>
    <img
      src={`/img/carousel/carousel-banner-${n}.jpg`}
      alt={alt}
      style={{ width: '100%', height: h, objectFit: 'cover' }}
    />
  </CarouselItem>
);
const photos = (h: number) => [
  photo(1, h, 'The Milky Way'),
  photo(2, h, 'Fog between dark mountains'),
  photo(3, h, 'Stars over hills at dusk'),
];
const LOOKS = ['default', 'light', 'dark', 'overlay'] as const,
  STATES = ['default', 'hovered', 'focused'] as const;
const look = (v: V): P =>
  v.look === 'overlay'
    ? { overlayControls: true }
    : { arrowColor: v.look === 'default' ? undefined : (v.look as 'light') };
const looks = (el: Element) => {
  const c = el.closest('.carousel')!.classList;
  return {
    look: c.contains('is-overlay')
      ? 'overlay'
      : c.contains('is-arrow-light')
        ? 'light'
        : c.contains('is-arrow-dark')
          ? 'dark'
          : 'default',
    arrowBackground: String(!el.classList.contains('is-transparent')),
  };
};
const force = (at: string) => (v: V) =>
  v.state === 'hovered'
    ? { [at]: ['hover'] }
    : v.state === 'focused'
      ? { [at]: ['focus', 'focus-visible'] }
      : undefined;
const empty = [0, 1, 2].map(i => (
  <CarouselItem key={i}>
    <div style={{ height: 80 }} />
  </CarouselItem>
));
const part = (p: P) => (
  <div data-part="" style={{ width: 320 }}>
    <Still>
      <Carousel {...p}>{empty}</Carousel>
    </Still>
  </div>
);
export default kit({
  name: 'Carousel',
  group: 'Components',
  sets: [
    {
      name: 'Components/Carousel/Arrow',
      code: 'Carousel draws its arrows. `arrow`, `arrowColor` and `arrowBackground` set them.',
      of: Carousel,
      at: '.carousel-arrow:not(.is-rotation)',
      ownSvg: true,
      board: 'border/border-hover',
      description:
        'The button that moves one step. `look` is arrowColor, or overlay for the look made for photos.',
      axes: {
        direction: ['prev', 'next'],
        look: LOOKS,
        arrowBackground: ['true', 'false'],
        state: [...STATES, 'disabled'],
      },
      render: v =>
        part({
          ...look(v),
          arrowBackground: v.arrowBackground === 'true',
          indicator: false,
          repeat: v.state !== 'disabled',
          value: v.state === 'disabled' && v.direction === 'next' ? 2 : 0,
        }),
      root: h => h.querySelector('.carousel-arrow:not([data-off])'),
      act: (h, v) =>
        h
          .querySelector(
            `.carousel-arrow.is-${v.direction === 'prev' ? 'next' : 'prev'}`
          )
          ?.setAttribute('data-off', ''),
      force: v => force(`.carousel-arrow.is-${v.direction}`)(v),
      toVariant: (_p, el) => ({
        ...looks(el),
        direction: el.classList.contains('is-prev') ? 'prev' : 'next',
        state: (el as HTMLButtonElement).disabled ? 'disabled' : 'default',
      }),
      names: { svg: 'glyph' },
    },
    {
      name: 'Components/Carousel/Rotation button',
      code: 'Carousel draws it with `autoplay` and `rotationControl`.',
      of: Carousel,
      at: '.carousel-arrow.is-rotation',
      ownSvg: true,
      board: 'border/border-hover',
      description:
        'Stops autoplay and starts it again, the `rotationControl` prop.',
      axes: {
        action: ['pause', 'play'],
        look: LOOKS,
        arrowBackground: ['true', 'false'],
        state: STATES,
      },
      render: v =>
        part({
          ...look(v),
          arrowBackground: v.arrowBackground === 'true',
          indicator: false,
          arrow: false,
          autoplay: true,
          interval: 1e8,
          rotationControl: true,
        }),
      root: h => h.querySelector('.is-rotation'),
      act: (h, v) => {
        if (v.action === 'play')
          h.querySelector<HTMLElement>('.is-rotation')!.click();
      },
      force: force('.is-rotation'),
      toVariant: (_p, el) => ({
        ...looks(el),
        action: /^Start/.test(el.getAttribute('aria-label') ?? '')
          ? 'play'
          : 'pause',
        state: 'default',
      }),
      names: { svg: 'glyph' },
    },
    {
      name: 'Components/Carousel/Indicator',
      code: 'Carousel draws its indicators. `indicatorStyle` sets their look.',
      of: Carousel,
      at: '.indicator-item',
      board: 'border/border-hover',
      description: 'One mark per position. `overlay` is the look over a photo.',
      axes: {
        indicatorStyle: ['dots', 'circles', 'lines', 'bars'],
        overlay: ['false', 'true'],
        active: ['false', 'true'],
        state: STATES,
      },
      render: v =>
        part({
          indicatorStyle: v.indicatorStyle as 'dots',
          indicatorInside: v.overlay === 'true',
          arrow: false,
        }),
      root: h => h.querySelector('[data-it]'),
      act: (h, v) =>
        h
          .querySelectorAll('.indicator-item')
          [v.active === 'true' ? 0 : 1].setAttribute('data-it', ''),
      force: force('[data-it]'),
      toVariant: (_p, el) => {
        const c = el.closest('.carousel')!;
        return {
          indicatorStyle:
            ['circles', 'lines', 'bars'].find(s =>
              c.classList.contains('is-indicator-' + s)
            ) ?? 'dots',
          overlay: String(
            c.classList.contains('is-overlay') && !!el.closest('.is-inside')
          ),
          active: String(el.classList.contains('is-active')),
          state: 'default',
        };
      },
    },
    {
      name: 'Components/Carousel',
      code: (_v, p) => ({
        arrow: p.on('previous arrow') || p.on('next arrow'),
      }),
      of: Carousel,
      width: 640,
      description:
        'Slides in a row, with arrows and indicators. Put your own slide in the slot. Nest Carousel/Arrow and Carousel/Indicator to change one part.',
      axes: {
        indicatorStyle: ['dots', 'circles', 'lines', 'bars'],
        indicatorInside: ['false', 'true'],
        indicatorPosition: ['bottom', 'top'],
        overlayControls: ['false', 'true'],
      },
      cols: 'indicatorStyle',
      render: v => (
        <Still>
          <Carousel
            indicatorStyle={v.indicatorStyle as 'dots'}
            indicatorInside={v.indicatorInside === 'true'}
            indicatorPosition={v.indicatorPosition as 'top'}
            overlayControls={v.overlayControls === 'true'}
          >
            {photos(320)}
          </Carousel>
        </Still>
      ),
      toVariant: (p, el) => ({
        indicatorInside: String(!!p.indicatorInside),
        indicatorPosition: p.indicatorPosition ?? 'bottom',
        overlayControls: String(el.classList.contains('is-overlay')),
      }),
      show: {
        'previous arrow': '.carousel-arrow.is-prev',
        'next arrow': '.carousel-arrow.is-next',
        indicator: '.carousel-indicator',
      },
      slots: { children: '.carousel-slides' },
      names: {
        '.carousel-container': 'view',
        '.carousel-slides': 'slides',
        '.carousel-item': 'slide',
        '.carousel-indicator': 'indicators',
      },
    },
  ],
  examples: [
    {
      title: 'Photo banner',
      note: 'The controls sit on the photo, in the overlay look.',
      width: 900,
      render: () => (
        <Still>
          <Carousel ariaLabel="Photos" indicatorInside indicatorStyle="lines">
            {photos(380)}
          </Carousel>
        </Still>
      ),
    },
    {
      title: 'Two in view',
      note: '`itemsToShow` is 2. Each step moves one trip.',
      width: 900,
      render: () => (
        <Still>
          <Carousel ariaLabel="Night trips" itemsToShow={2} arrowColor="dark">
            {[
              ['Milky Way camp', 'Two nights far from any town, with a guide.'],
              ['Above the fog', 'A sunrise walk along the ridge.'],
              ['Last light', 'An evening in the hills as the stars come out.'],
            ].map(([a, b], i) => (
              <CarouselItem key={a}>
                <div style={{ padding: 12 }}>
                  <Box>
                    <img
                      src={`/img/carousel/carousel-banner-${i + 1}.jpg`}
                      alt=""
                      style={{
                        width: '100%',
                        height: 200,
                        objectFit: 'cover',
                        borderRadius: 6,
                        marginBottom: 16,
                      }}
                    />
                    <Title as="p" size="5">
                      {a}
                    </Title>
                    <SubTitle as="p" size="6" mb="0">
                      {b}
                    </SubTitle>
                  </Box>
                </div>
              </CarouselItem>
            ))}
          </Carousel>
        </Still>
      ),
    },
    {
      title: 'What customers say',
      note: 'It turns by itself, so it has a button that stops it.',
      width: 900,
      render: () => (
        <Still>
          <Carousel
            ariaLabel="Reviews"
            autoplay
            interval={1e8}
            rotationControl
            indicatorStyle="circles"
            arrowBackground={false}
          >
            {[
              [
                'We moved the whole team over in an afternoon.',
                'Maya Torres',
                'Operations lead',
              ],
              [
                'The reports save me a day each month.',
                'Ben Okafor',
                'Finance manager',
              ],
              ['Setup took ten minutes.', 'Lena Park', 'Shop owner'],
            ].map(([q, n, r]) => (
              <CarouselItem key={n}>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                    padding: '88px 96px 32px',
                  }}
                >
                  <Title as="p" size="4">
                    {q}
                  </Title>
                  <div
                    style={{ display: 'flex', alignItems: 'center', gap: 12 }}
                  >
                    <Avatar name={n} />
                    <div style={{ textAlign: 'start' }}>
                      <Paragraph textWeight="bold">{n}</Paragraph>
                      <Paragraph>{r}</Paragraph>
                    </div>
                  </div>
                </div>
              </CarouselItem>
            ))}
          </Carousel>
        </Still>
      ),
    },
  ],
  docs: {
    summary:
      'A row of slides that shows one at a time, or several, with arrows and marks to move through them.',
    anatomy: [
      ['view', 'The window the slides move in.'],
      ['slides', 'The `children` slot. It holds what is in view.'],
      ['arrow', 'Moves one step back or forward. Turn each off on its own.'],
      [
        'indicators',
        'One mark for each place the view can stop. The current one is filled.',
      ],
      [
        'rotation button',
        'Stops and starts autoplay. Add it at the top center when the carousel turns by itself.',
      ],
    ],
    usage: [
      'Put a picture or any layer in the slot. The view takes its height from the slide.',
      'For several in view, `itemsToShow`, place them side by side in the slot at equal widths. Code can set a number for each screen width.',
      'Over a photo, turn on `indicatorInside` and `overlayControls`. They go together in code unless you say otherwise.',
      'Add or remove Indicator instances to match the number of slides, and keep one active.',
      '`animation` is slide or fade, `arrowHover` shows the arrows only under the pointer, and `iconPrev` and `iconNext` change their icons. None of the three has a variant.',
      'On a phone the arrows are 36 px, and the marks are smaller too.',
    ],
    dos: [
      'Put the slide that matters most first.',
      'Give a carousel that turns by itself a button to stop it.',
      'Keep the slides the same height.',
    ],
    donts: [
      "Don't hide something people need behind the second slide.",
      "Don't use white arrows without a background on a light photo.",
    ],
    states: [
      'An arrow is default, hovered, focused or disabled. It is disabled at the ends when `repeat` is off.',
      'An indicator is active for the slide in view, and grows a little under the pointer.',
      'With autoplay the rotation button shows pause while it turns, and play once it is stopped.',
    ],
    a11y: [
      'Give it a name that says what it shows, such as Night trips, and leave out the word carousel.',
      'The left and right arrow keys move it while focus is on an arrow or an indicator.',
      'Slides out of view are hidden from screen readers and take no focus.',
      'Autoplay waits while the pointer or focus is inside. WCAG also asks for a button to stop it.',
      'The marks sit 24 px apart, center to center. A resting mark is under 3:1 on the page, and a border color can fix that in code.',
    ],
    props: [
      'itemsToShow',
      'itemsToScroll',
      'autoplay',
      'rotationControl',
      'repeat',
      'animation',
      'arrow',
      'arrowColor',
      'arrowBackground',
      'indicator',
      'indicatorStyle',
      'indicatorInside',
      'indicatorPosition',
      'overlayControls',
    ],
  },
});
