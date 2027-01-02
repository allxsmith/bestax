import { Tag } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import {
  Box,
  c,
  Code,
  col,
  H,
  line,
  List,
  P,
  Page,
  panel,
  row,
  Strong,
} from '../specs/pages/page';
// Newest first. An entry is a record of that day, so its versions and counts are written out and stay as they are.
const ENTRIES: {
  version: string;
  date: string;
  note: string;
  matches: [string, string][];
  added: string[];
}[] = [
  {
    version: '1.0',
    date: '2 January 2027',
    note: 'The first version of the bestax design kit, Library edition.',
    matches: [
      ['@allxsmith/bestax-bulma', '5.104.2'],
      ['@allxsmith/bestax-charts', '1.10.4'],
      ['@allxsmith/bestax-ai', '1.7.1'],
      ['@allxsmith/bestax-forms', '2.0.0'],
    ],
    added: [
      'Components from the library, the charts, the AI kit and the forms package. Each has a page with its variants, examples in light and dark, and notes for designers.',
      'Color variables with a light and a dark mode, and the full range of shades behind them.',
      'The twelve themes of bestax.io, such as Fennel, Depot and High Contrast, as modes that restyle every component in light and in dark.',
      'Variables for sizes, spacing, corner radius, controls, breakpoints, font families and weights, each with its CSS name.',
      'Text styles for titles, subtitles, text and code, and the default shadow.',
      'Icons from Font Awesome Free, ready to swap into any component that takes one.',
      '87 patterns on twelve pages, such as pricing sections, forms and dashboards, and the home pages of 66 templates.',
      'This guide: Start here, and pages for colors, typography, spacing and radius, shadows and icons.',
    ],
  },
];
export default kit({
  name: 'Changelog',
  group: 'Kit',
  page: 'Changelog',
  sets: [],
  screens: [
    {
      name: 'Changelog',
      width: 1440,
      dark: false,
      render: () => (
        <Page
          group="bestax design kit"
          title="Changelog"
          summary="What changed in the kit, and which version of the code each release matches. The newest release is at the top."
        >
          {ENTRIES.map(e => (
            <section
              key={e.version}
              data-kit-name={'Version ' + e.version}
              style={{ ...panel, ...col(24) }}
            >
              <Box name="title" style={row(16, { alignItems: 'center' })}>
                <H>{'Version ' + e.version}</H>
                <P name="date" style={{ flex: 1 }}>
                  {e.date}
                </P>
                {e === ENTRIES[0] ? (
                  <Tag color="primary" isLight>
                    Latest
                  </Tag>
                ) : null}
              </Box>
              <P>{e.note}</P>
              <Box name="matches" style={col(8)}>
                <Strong name="heading">Matches</Strong>
                <Box name="table" style={col(0)}>
                  {e.matches.map(([a, b]) => (
                    <Box
                      key={a}
                      name="row"
                      style={row(24, { padding: '8px 0', ...line })}
                    >
                      <Code
                        name="package"
                        style={{
                          width: 320,
                          flexShrink: 0,
                          lineHeight: '24px',
                        }}
                      >
                        {a}
                      </Code>
                      <P name="version" style={{ flex: 1 }}>
                        {b}
                      </P>
                    </Box>
                  ))}
                </Box>
              </Box>
              <Box name="added" style={col(8)}>
                <Strong name="heading">Added</Strong>
                <List items={e.added} />
              </Box>
            </section>
          ))}
          <P style={{ color: c('text') }}>
            Later releases list what was added, changed and fixed, and which
            components moved to Deprecated.
          </P>
        </Page>
      ),
    },
  ],
});
