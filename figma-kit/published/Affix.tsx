import {
  Affix,
  Box,
  Button,
  Buttons,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
// fixed parts stay inside this frame instead of the window
const Page = ({ children, title, text, h = 300 }: any) => (
  <div
    data-kit-name="page"
    style={{
      position: 'relative',
      transform: 'translate(0,0)',
      height: h,
      overflow: 'hidden',
      borderRadius: 8,
      background: 'var(--bulma-scheme-main-bis)',
      padding: 24,
    }}
  >
    <Title as="h3" size="5">
      {title}
    </Title>
    {text.map((t: string) => (
      <Paragraph key={t} mb="3">
        {t}
      </Paragraph>
    ))}
    {children}
  </div>
);
/** The screen with the content in its corner: what the set draws. An Affix alone is only the content, so it has no component of its own and stays plain layers. */
const Screen = ({ position, over, children }: any) => (
  <div
    data-stage=""
    data-kit-name="screen"
    style={{
      position: over ? 'absolute' : 'relative',
      transform: 'translate(0,0)',
      ...(over ? { inset: 0 } : { width: 480, height: 280 }),
    }}
  >
    <Affix position={position}>{children}</Affix>
  </div>
);
const where = ['bottom-right', 'bottom-left', 'top-right', 'top-left'] as const;
export default kit({
  name: 'Affix',
  group: 'Components',
  sets: [
    {
      name: 'Components/Affix',
      code: (v, p) => (
        <Affix position={v.position as 'top-left'}>{p.slot('children')}</Affix>
      ),
      of: Screen,
      solo: true,
      width: 480,
      root: h => h.querySelector('[data-stage]'),
      description:
        'Keeps its content in a corner of the screen. Resize it to the screen and put the content in the slot.',
      axes: { position: where },
      cols: 'position',
      render: v => (
        <Screen position={v.position}>
          <Button color="primary">Send feedback</Button>
        </Screen>
      ),
      toVariant: (p: any) => ({ position: p.position ?? 'bottom-right' }),
      slots: { children: '.affix' },
    },
  ],
  examples: [
    {
      title: 'A feedback button',
      note: 'It stays in the corner while the page scrolls under it.',
      render: () => (
        <Page
          title="Release notes"
          text={[
            'Search now matches tags as well as titles.',
            'The list remembers the last filter you used, on every device.',
          ]}
        >
          <Screen over>
            <Button color="primary">Send feedback</Button>
          </Screen>
        </Page>
      ),
    },
    {
      title: 'A consent notice',
      note: 'Bottom left, out of the way of the text. Keep it small: it covers what is under it.',
      width: 900,
      render: () => (
        <Page
          h={420}
          title="Rooms in the old harbor"
          text={[
            'Every room looks out on the water. Breakfast is from seven to ten.',
          ]}
        >
          <Screen over position="bottom-left">
            <Box style={{ maxWidth: 380 }}>
              <Title as="h4" size="6">
                Cookies
              </Title>
              <Paragraph mb="4">
                We count visits to see which pages help. Nothing is shared with
                advertisers.
              </Paragraph>
              <Buttons>
                <Button color="primary" size="small">
                  Allow
                </Button>
                <Button size="small">Only what is needed</Button>
              </Buttons>
            </Box>
          </Screen>
        </Page>
      ),
    },
  ],
  docs: {
    summary:
      'Keeps something in a corner of the screen while the page scrolls.',
    anatomy: [
      [
        'screen',
        'The edge of the browser window. Affix draws nothing itself. In this file the frame stands in for the window.',
      ],
      ['content', 'The `children` slot, 24 px from both edges.'],
    ],
    usage: [
      'Place the component over a screen and resize it to the screen. The content keeps its corner.',
      '`position` picks the corner. It does not flip in right to left text.',
      'The content is never wider than the screen less 24 px on each side, so text in it wraps.',
      'It lies over the page, and under menus that drop down, dialogs and the fixed navbar.',
      'For one round icon button, use FloatButton. For a message that goes away by itself, use Toast.',
      'To change the 24 px in code, set `--bulma-affix-offset-vertical` and `--bulma-affix-offset-horizontal`.',
    ],
    dos: [
      'Keep it small. On a phone it covers a large part of the page.',
      'Leave room at the end of the page, so the last line can scroll clear of it.',
    ],
    donts: [
      "Don't put two things in the same corner.",
      "Don't keep text in it that people need to read the page.",
    ],
    states: ['It has no states and no motion. What is inside keeps its own.'],
    a11y: [
      'It has no role. Content that needs one, such as a consent notice, brings its own region with a name.',
      'Tab and screen readers reach it where it stands in the code, not where it shows. Put it after the main content.',
      'It can cover a focused link. Give the page scroll padding as tall as the content plus its offset.',
      'It does not scroll. Tall content needs a scrolling part of its own, with the buttons outside it.',
    ],
    props: ['children', 'position', 'portal'],
  },
});
