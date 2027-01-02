import type { ReactNode } from 'react';
import {
  Button,
  Buttons,
  Card,
  CardHeaderIcon,
  Checkbox,
  Icon,
  Input,
  Select,
  Tag,
} from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import counts from '../registry/counts.json';
import {
  Box,
  c,
  Code,
  col,
  line,
  Link,
  P,
  Page,
  panel,
  row,
  Strong,
} from '../specs/pages/page';
const Step = ({
  n,
  title,
  lines,
  children,
  more,
}: {
  n: number;
  title: string;
  lines: string[];
  children: ReactNode;
  more?: ReactNode;
}) => (
  <section
    data-kit-name={`${n}. ${title}`}
    style={row(64, { alignItems: 'flex-start' })}
  >
    <Box name="steps" style={col(16, { width: 480, flexShrink: 0 })}>
      <P
        name="heading"
        style={{
          fontSize: 24,
          fontWeight: 600,
          lineHeight: 1.125,
          color: c('text-strong'),
        }}
      >{`${n}. ${title}`}</P>
      {lines.map(t => (
        <P key={t}>{t}</P>
      ))}
      {more}
    </Box>
    <Box name="example" style={{ ...panel, flex: 1, minWidth: 0 }}>
      {children}
    </Box>
  </section>
);
const Pair = ({ figma, react }: { figma: string; react: string }) => (
  <Box name="row" style={row(24, { padding: '8px 0', ...line })}>
    <P name="figma" style={{ width: 280, flexShrink: 0 }}>
      {figma}
    </P>
    <Code name="react" style={{ flex: 1, lineHeight: '24px' }}>
      {react}
    </Code>
  </Box>
);
const Swatch = ({
  name,
  color,
  use,
}: {
  name: string;
  color: string;
  use: string;
}) => (
  <Box
    name="row"
    style={row(16, { padding: '8px 0', alignItems: 'center', ...line })}
  >
    <Box
      name={name}
      style={{
        width: 48,
        height: 32,
        flexShrink: 0,
        borderRadius: 6,
        border: `1px solid ${c('border')}`,
        background: c(color),
      }}
    />
    <Strong style={{ width: 232, flexShrink: 0 }}>{name}</Strong>
    <P style={{ flex: 1 }}>{use}</P>
  </Box>
);
const Project = () => (
  <Card
    m="0"
    header="Apollo"
    headerIcon={
      <CardHeaderIcon>
        <Icon name="angle-down" />
      </CardHeaderIcon>
    }
    footer={['Open', 'Share']}
  >
    <p>
      Six people are working on this project. The next milestone is on Friday.
    </p>
  </Card>
);
const PATTERNS = [
  ['Marketing sections', 'Hero, pricing, testimonials, questions, newsletter'],
  ['Site navigation', 'Top bar, footer, search, docs sidebar, error page'],
  ['Dashboards and apps', 'App shell, number tiles, charts, tables, board'],
  ['Forms and booking', 'Contact, booking, reservation and step forms'],
  ['Accounts', 'Signing in, signing up, passwords'],
  ['Store', 'Product card, gallery, cart, checkout, reviews'],
  ['Search and listings', 'Filters, results, a map, saved items'],
  ['Chat and messaging', 'Chat panel, channels, message feed'],
  ['Articles and docs', 'Article, post list, code, documents, menu'],
  ['Events and schedules', 'Event list, month calendar, timetable'],
  ['Finance', 'Cards, price history, order book'],
  ['Sports', 'Bracket, fixtures, scoreboard, standings'],
];
export default kit({
  name: 'Start here',
  group: 'Kit',
  page: 'Start here',
  sets: [],
  screens: [
    {
      name: 'Start here',
      width: 1440,
      dark: false,
      render: () => (
        <Page
          group="bestax design kit"
          title="Start here"
          summary="Every component here is drawn from the React library, so what you design is what a developer can build. These nine steps cover the whole kit."
        >
          <Step
            n={1}
            title="Find a component"
            lines={[
              'Open Assets in the left sidebar and search by name, such as Button, Card or Tabs. Drag the one you want onto the canvas.',
              'Or open its page in this file. Every component has a page with all its variants, examples in light and dark, and notes on when to use it.',
              'To make a field, a card or a button as wide as the frame around it, set its width to Fill container.',
              'Keep it as an instance. A detached copy gets no updates.',
            ]}
          >
            <Box name="components" style={col(24)}>
              <Buttons m="0">
                <Button color="primary">Save changes</Button>
                <Button color="primary" isLight>
                  Save draft
                </Button>
                <Button>Cancel</Button>
              </Buttons>
              <Box name="tags" style={row(8)}>
                <Tag color="success">Paid</Tag>
                <Tag color="warning">Due</Tag>
                <Tag color="danger">Late</Tag>
              </Box>
              <Box name="field">
                <Input
                  aria-label="Email"
                  iconLeftName="envelope"
                  placeholder="you@example.com"
                />
              </Box>
              <Checkbox defaultChecked>Email me updates</Checkbox>
            </Box>
          </Step>
          <Step
            n={2}
            title="Read the names"
            lines={[
              'Select an instance and look at the right sidebar. Properties and values have the same names as the props in React, so a developer can copy them.',
              'default means the prop is left out. state covers what someone does to the component: hovered, focused, active, disabled, loading.',
              'When one component has several looks, each look is its own component, such as Button/Outlined.',
            ]}
          >
            <Box name="names" style={col(24)}>
              <Buttons m="0">
                <Button color="danger" size="medium" isOutlined>
                  <Icon name="trash" />
                  <span>Delete project</span>
                </Button>
              </Buttons>
              <Box name="table" style={col(0)}>
                <Box name="row" style={row(24, { padding: '8px 0', ...line })}>
                  <Strong name="figma" style={{ width: 280, flexShrink: 0 }}>
                    In Figma
                  </Strong>
                  <Strong name="react" style={{ flex: 1 }}>
                    In React
                  </Strong>
                </Box>
                <Pair figma="Button/Outlined" react="<Button isOutlined>" />
                <Pair figma="color: danger" react={'color="danger"'} />
                <Pair figma="size: medium" react={'size="medium"'} />
                <Pair figma="state: disabled" react="isDisabled" />
                <Pair figma="children: Delete project" react="Delete project" />
              </Box>
            </Box>
          </Step>
          <Step
            n={3}
            title="Swap an icon"
            lines={[
              'Turn on hasIconLeft or hasIconRight in the right sidebar.',
              'Then open iconLeft or iconRight and choose another icon. Search by its Font Awesome name, such as download. All of them are on the Icons page.',
            ]}
          >
            <Box name="icons" style={col(24)}>
              <Buttons m="0">
                <Button color="link">
                  <Icon name="download" />
                  <span>Download</span>
                </Button>
                <Button>
                  <Icon name="share-nodes" />
                  <span>Share</span>
                </Button>
                <Button>
                  <span>Next</span>
                  <Icon name="arrow-right" />
                </Button>
              </Buttons>
              <Input
                aria-label="Search"
                iconLeftName="magnifying-glass"
                placeholder="Search projects"
              />
            </Box>
          </Step>
          <Step
            n={4}
            title="Fill a slot"
            lines={[
              'A slot is an open area inside a component. In Card, children is the slot for the content.',
              'Drag layers or other components into the slot, from the canvas or from Assets. The component grows to fit.',
              'For several parts, put a Stack into the slot first. It keeps the space between them.',
              'To go back, reset the slot in the right sidebar.',
            ]}
          >
            <Box name="slots" style={row(24, { alignItems: 'flex-start' })}>
              <Box name="text in the slot" style={{ flex: 1, minWidth: 0 }}>
                <Project />
              </Box>
              <Box name="a form in the slot" style={{ flex: 1, minWidth: 0 }}>
                <Card
                  m="0"
                  header="Invite someone"
                  footer={['Cancel', 'Invite']}
                >
                  <div data-kit-name="form" style={col(16)}>
                    <Box name="field">
                      <Input
                        aria-label="Email"
                        iconLeftName="envelope"
                        placeholder="you@example.com"
                      />
                    </Box>
                    <Checkbox defaultChecked>Can edit</Checkbox>
                  </div>
                </Card>
              </Box>
            </Box>
          </Step>
          <Step
            n={5}
            title="Start from a pattern or a template"
            lines={[
              `The pages under Patterns hold ${counts.blocks} blocks made from these components. Copy the frame you need into your own page or file, then change its words, icons and variants.`,
              'When you change the width of a block, its columns share the room. They do not stack by themselves as they do on a phone.',
              `The pages under Templates show ${counts.templates} whole home pages, for desktop and phone, most of them in dark too. Copy a frame the same way.`,
            ]}
          >
            <Box name="patterns" style={col(0)}>
              <Box name="row" style={row(24, { padding: '8px 0', ...line })}>
                <Strong name="heading" style={{ width: 232, flexShrink: 0 }}>
                  Page
                </Strong>
                <Strong name="heading" style={{ flex: 1 }}>
                  What you find there
                </Strong>
              </Box>
              {PATTERNS.map(([a, b]) => (
                <Box
                  key={a}
                  name="row"
                  style={row(24, { padding: '8px 0', ...line })}
                >
                  <Strong style={{ width: 232, flexShrink: 0 }}>{a}</Strong>
                  <P style={{ flex: 1 }}>{b}</P>
                </Box>
              ))}
            </Box>
          </Step>
          <Step
            n={6}
            title="Switch between light and dark"
            lines={[
              'Colors are variables in the Semantic collection, which has two modes, Light and Dark.',
              'Select a frame. Under Appearance in the right sidebar choose Apply variable mode, then Semantic, then Dark. Everything inside the frame follows.',
              'Give the frame a fill from Semantic too, such as scheme/main, or its background stays as it is.',
            ]}
          >
            <Box name="modes" style={row(24)}>
              {['Light', 'Dark'].map(m => (
                <div
                  key={m}
                  data-kit-mode={m}
                  data-kit-name={m}
                  style={{
                    ...col(16),
                    flex: 1,
                    minWidth: 0,
                    padding: 24,
                    borderRadius: 12,
                    border: `1px solid ${c('border')}`,
                    background: c('scheme-main'),
                  }}
                >
                  <Strong>{m}</Strong>
                  <Project />
                  <Buttons m="0">
                    <Button color="primary">Save changes</Button>
                    <Button>Cancel</Button>
                  </Buttons>
                </div>
              ))}
            </Box>
          </Step>
          <Step
            n={7}
            title="Try a theme"
            lines={[
              'The twelve themes of bestax.io are modes as well. A theme changes the colors, fonts, corners, lines and shadows of everything in a frame.',
              'Under Apply variable mode choose Theme and then a theme. Four more are under More themes. Each one works with Light and with Dark.',
              'The Themes page shows all twelve. To go back, choose Bestax under Theme and None under More themes.',
            ]}
          >
            <Box name="themes" style={row(24)}>
              {[
                ['Fennel', 'Theme'],
                ['Ember', 'Theme'],
              ].map(([name, set]) => (
                <div
                  key={name}
                  data-kit-mode="Light"
                  data-kit-name={name}
                  data-kit-theme={`${set}/${name}`}
                  style={{
                    ...col(16),
                    flex: 1,
                    minWidth: 0,
                    padding: 24,
                    borderRadius: 12,
                    border: `1px solid ${c('border')}`,
                    background: c('scheme-main'),
                  }}
                >
                  <Strong>{name}</Strong>
                  <Project />
                  <Buttons m="0">
                    <Button color="primary">Save changes</Button>
                    <Button>Cancel</Button>
                  </Buttons>
                </div>
              ))}
            </Box>
          </Step>
          <Step
            n={8}
            title="Use the variables and styles"
            lines={[
              'Use them on your own layers as well, so those follow the mode and match the code.',
              'Semantic has the colors. Dimensions has spacing, corner radius and sizes. Text styles cover titles, subtitles, text and code.',
              'Each variable carries its CSS name, which Dev Mode shows to developers.',
              'The Brand blues are for the bestax logo. For your main actions use primary.',
            ]}
          >
            <Box name="variables" style={col(0)}>
              <Swatch
                name="scheme/main"
                color="scheme-main"
                use="The page behind everything"
              />
              <Swatch
                name="surface/background"
                color="background"
                use="A quiet area on the page"
              />
              <Swatch
                name="border/border"
                color="border"
                use="Lines and outlines"
              />
              <Swatch name="text/text" color="text" use="Body text" />
              <Swatch
                name="text/text-strong"
                color="text-strong"
                use="Titles and names"
              />
              <Swatch
                name="primary/base"
                color="primary"
                use="The main action"
              />
              <Swatch
                name="danger/base"
                color="danger"
                use="Deleting, and errors"
              />
            </Box>
          </Step>
          <Step
            n={9}
            title="Ask for a change"
            lines={[
              'Open an issue on GitHub. One component per issue is easiest to act on.',
              'If something here looks different from the real component, that is a mistake in the kit. Please report that too.',
            ]}
            more={<Link to="https://github.com/allxsmith/bestax/issues" />}
          >
            <Box name="what to write" style={col(0)}>
              <Strong name="heading" style={{ paddingBottom: 8 }}>
                What to put in the issue
              </Strong>
              {[
                ['Component', 'Its name in the kit, such as Form/Select.'],
                [
                  'Problem',
                  'What you were designing and where the kit stopped you.',
                ],
                ['Change', 'What you would like it to do instead.'],
                ['Picture', 'A screenshot or a link to your frame.'],
                ['Version', 'The bestax-bulma version on the cover.'],
              ].map(([a, b]) => (
                <Box
                  key={a}
                  name="row"
                  style={row(24, { padding: '8px 0', ...line })}
                >
                  <Strong style={{ width: 160, flexShrink: 0 }}>{a}</Strong>
                  <P style={{ flex: 1 }}>{b}</P>
                </Box>
              ))}
            </Box>
          </Step>
        </Page>
      ),
    },
  ],
});
