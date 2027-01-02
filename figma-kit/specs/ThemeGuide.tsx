import type { ReactNode } from 'react';
import {
  Button,
  Buttons,
  Checkbox,
  Icon,
  Input,
  Paragraph,
  Progress,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import {
  Box,
  c,
  Code,
  col,
  line,
  P,
  Page,
  panel,
  row,
  Section,
  Strong,
} from '../specs/pages/page';

/** The ready-made themes of bestax.io in the order of its page, with the collection that holds each one's mode. */
const THEMES: [string, string, string, string][] = [
  [
    'Fennel',
    'Theme',
    'Violet on a pale lavender page, and plum at night.',
    'health, booking and back-office apps',
  ],
  [
    'Depot',
    'Theme',
    'Railway green with signal yellow, and tall, narrow headings.',
    'dashboards and internal tools',
  ],
  [
    'Butter',
    'Theme',
    'Black ink on butter yellow, and gold on brown-black at night.',
    'brands that want to be remembered',
  ],
  [
    'Daylight',
    'Theme',
    'Ink-blue buttons, teal links and a low sun for warnings.',
    'charts and tables that carry their own color',
  ],
  [
    'Brook',
    'Theme',
    'Deep teal on cream paper, with a bookish serif for headings.',
    'reading, docs and communities',
  ],
  [
    'Ember',
    'Theme',
    'Terracotta and soft serif headings, lit like a wood oven.',
    'food, travel and shops',
  ],
  [
    'Studio',
    'Theme',
    'Electric indigo on clean white, pill buttons and big, tight headings.',
    'launch pages and agencies',
  ],
  [
    'Berry',
    'Theme',
    'Raspberry, rounded type and soft corners.',
    'schools, clubs and anything for families',
  ],
  [
    'Mono',
    'More themes',
    'Black, white and hairlines. No shadows and no round corners.',
    'a neutral start for any brand',
  ],
  [
    'Volt',
    'More themes',
    'Acid lime on near-black, with monospaced headings.',
    'developer tools, in the dark first',
  ],
  [
    'Nightfall',
    'More themes',
    'Ice blue on deep navy, with a moon-yellow accent.',
    'night scenes, music and space',
  ],
  [
    'High Contrast',
    'More themes',
    'Black and white with thick edges and hard shadows, ultramarine by day and electric yellow by night.',
    'readers who need strong contrast, and anything bold',
  ],
];
const Sample = ({ mode, theme }: { mode: string; theme?: string }) => (
  <div
    data-kit-mode={mode}
    data-kit-name={mode}
    {...(theme ? { 'data-kit-theme': theme } : {})}
    style={{
      ...col(16),
      flex: 1,
      minWidth: 0,
      padding: 24,
      borderRadius: 12,
      border: `1px solid ${c('border')}`,
      background: c('body-background-color'),
    }}
  >
    <Box name="tags" style={row(8)}>
      <Tag color="primary">New</Tag>
      <Tag color="success">Paid</Tag>
      <Tag color="warning">Due</Tag>
    </Box>
    <Title as="h3" size="4" m="0">
      Plan the week
    </Title>
    <Paragraph m="0">Three jobs are open and one is late.</Paragraph>
    <Input
      aria-label="Email"
      iconLeftName="envelope"
      placeholder="you@example.com"
    />
    <Progress color="primary" value={75} max={100} m="0" />
    <Checkbox defaultChecked color="primary">
      Tell me when it is done
    </Checkbox>
    <Buttons m="0">
      <Button color="primary">Save</Button>
      <Button color="link" isOutlined>
        <Icon name="share-nodes" />
        <span>Share</span>
      </Button>
      <Button>Cancel</Button>
    </Buttons>
  </div>
);
const Step = ({ n, children }: { n: number; children: ReactNode }) => (
  <Box name="step" style={row(12)}>
    <Strong name="number" style={{ width: 16, flexShrink: 0 }}>
      {n}
    </Strong>
    <P style={{ flex: 1 }}>{children}</P>
  </Box>
);
export default kit({
  name: 'Themes',
  group: 'Kit',
  page: 'Themes',
  sets: [],
  screens: [
    {
      name: 'Themes',
      width: 1440,
      dark: false,
      render: () => (
        <Page
          group="Foundations"
          title="Themes"
          summary="Twelve ready-made looks for every component in this file. A theme changes the colors, fonts, corners, lines and shadows, in light and in dark."
        >
          <Section title="Switch to a theme">
            <Box name="how" style={row(64, { alignItems: 'flex-start' })}>
              <Box name="steps" style={col(12, { flex: 1, minWidth: 0 })}>
                <Step n={1}>
                  Select a frame. To change a whole page, click an empty spot on
                  the canvas instead.
                </Step>
                <Step n={2}>
                  Under Appearance in the right sidebar choose Apply variable
                  mode, then Theme, then the theme you want.
                </Step>
                <Step n={3}>
                  Mono, Volt, Nightfall and High Contrast are under More themes,
                  because one collection has room for ten modes.
                </Step>
                <Step n={4}>
                  Choose Light or Dark under Semantic, as before. Every theme
                  has both.
                </Step>
                <Step n={5}>
                  To go back, choose Bestax under Theme and None under More
                  themes. If both are set, the one under Theme wins.
                </Step>
              </Box>
              <Box
                name="what stays"
                style={col(0, { ...panel, flex: 1, minWidth: 0 })}
              >
                <Strong name="heading" style={{ paddingBottom: 8 }}>
                  What does not change with a theme
                </Strong>
                {[
                  ['Templates', 'Each one has its own look.'],
                  [
                    'Underlines',
                    'Mono and High Contrast underline links in code. Here the links only change color.',
                  ],
                  [
                    'Ember headings',
                    'In code the letters of Fraunces are a little softer.',
                  ],
                ].map(([a, b]) => (
                  <Box
                    key={a}
                    name="row"
                    style={row(24, { padding: '8px 0', ...line })}
                  >
                    <Strong style={{ width: 144, flexShrink: 0 }}>{a}</Strong>
                    <P style={{ flex: 1 }}>{b}</P>
                  </Box>
                ))}
              </Box>
            </Box>
          </Section>
          <Section title="The twelve themes" gap={48}>
            {THEMES.map(([name, set, text, best]) => (
              <div
                key={name}
                data-kit-name={name}
                style={row(48, { alignItems: 'flex-start' })}
              >
                <Box
                  name="about"
                  style={col(12, { width: 320, flexShrink: 0 })}
                >
                  <P
                    name="heading"
                    style={{
                      fontSize: 24,
                      fontWeight: 600,
                      lineHeight: 1.125,
                      color: c('text-strong'),
                    }}
                  >
                    {name}
                  </P>
                  <P>{text}</P>
                  <P
                    name="good for"
                    style={{ color: c('text-weak') }}
                  >{`Good for ${best}.`}</P>
                  <Code name="mode">{`${set} / ${name}`}</Code>
                </Box>
                <Box name="examples" style={row(24, { flex: 1, minWidth: 0 })}>
                  <Sample mode="Light" theme={`${set}/${name}`} />
                  <Sample mode="Dark" theme={`${set}/${name}`} />
                </Box>
              </div>
            ))}
          </Section>
          <Section title="For developers">
            <P>
              In code a theme is one stylesheet, imported after bestax.css. The
              names in this file are the names of the stylesheets. See each one
              live and copy it at bestax.io/themes.
            </P>
          </Section>
        </Page>
      ),
    },
  ],
});
