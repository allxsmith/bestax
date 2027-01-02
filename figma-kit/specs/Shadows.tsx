import { Card } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import tokens from '../cache/tokens.json';
import {
  Box,
  c,
  Code,
  col,
  line,
  List,
  P,
  Page,
  row,
  Section,
  Strong,
} from '../specs/pages/page';
const hex = (n: string) =>
  (
    tokens.vars.find(v => v.c === 'Semantic' && v.n === n) as unknown as {
      hex: string[];
    }
  ).hex;
const percent = (h: string) =>
  `${h.slice(0, 7)} at ${Math.round((parseInt(h.slice(7) || 'ff', 16) / 255) * 100)}%`;
const cells = [200, 300, 220, 220];
const Row = ({ t, head }: { t: string[]; head?: boolean }) => (
  <Box name="row" style={row(24, { padding: '8px 0', ...line })}>
    {t.map((x, i) =>
      head || i === 0 ? (
        <Strong key={i} name="cell" style={{ width: cells[i], flexShrink: 0 }}>
          {x}
        </Strong>
      ) : (
        <P key={i} name="cell" style={{ width: cells[i], flexShrink: 0 }}>
          {x}
        </P>
      )
    )}
  </Box>
);
export default kit({
  name: 'Shadows',
  group: 'Foundations',
  page: 'Shadows',
  sets: [],
  screens: [
    {
      name: 'Shadows',
      width: 1440,
      dark: false,
      render: () => (
        <Page
          group="Foundations"
          title="Shadows"
          summary="bestax has one shadow, the effect style Shadow/default. It lifts a surface off the page."
        >
          {tokens.effects.map(e => (
            <Section
              key={e.n}
              title={e.n}
              note="Light and dark use different shadow colors. On dark it is a faint glow, so the edge of a surface still shows."
              gap={24}
            >
              <Box name="modes" style={row(24)}>
                {['Light', 'Dark'].map(m => (
                  <div
                    key={m}
                    data-kit-mode={m}
                    data-kit-name={m}
                    style={{
                      ...col(24),
                      flex: 1,
                      minWidth: 0,
                      padding: 48,
                      borderRadius: 12,
                      border: `1px solid ${c('border')}`,
                      background: c('scheme-main'),
                    }}
                  >
                    <Strong>{m}</Strong>
                    <Box
                      name="surface"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        height: 120,
                        borderRadius: 12,
                        background: c('scheme-main'),
                        boxShadow: c('shadow'),
                      }}
                    >
                      <P name="style">{e.n}</P>
                    </Box>
                    <Card m="0" header="Apollo" footer={['Open', 'Share']}>
                      <p>The next milestone is on Friday.</p>
                    </Card>
                  </div>
                ))}
              </Box>
              <Box name="layers" style={col(0)}>
                <Row head t={['Layer', 'Shape', 'Light', 'Dark']} />
                {e.layers.map(l => (
                  <Row
                    key={l.cv}
                    t={[
                      l.cv,
                      `x ${l.x}, y ${l.y}, blur ${l.blur}, spread ${l.spread}`,
                      percent(hex(l.cv)[0]),
                      percent(hex(l.cv)[1]),
                    ]}
                  />
                ))}
              </Box>
              <Box name="css" style={row(24)}>
                <Strong style={{ width: 200, flexShrink: 0 }}>
                  CSS variable
                </Strong>
                <Code name="css" style={{ flex: 1, lineHeight: '24px' }}>
                  --bulma-shadow
                </Code>
              </Box>
            </Section>
          ))}
          <Section title="Usage">
            <List
              items={[
                'Cards, boxes, dropdowns, popovers and other raised surfaces already have it. You only need the style for a surface of your own.',
                'Give the surface a fill. A shadow on a layer with no fill follows its contents instead of its shape.',
                "Don't stack surfaces with shadows inside one another. Use a border inside a card.",
              ]}
            />
          </Section>
        </Page>
      ),
    },
  ],
});
