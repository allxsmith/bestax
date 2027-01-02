import type { ReactNode } from 'react';
import { kit } from 'kit';
import tokens from '../cache/tokens.json';
import {
  Box,
  c,
  Code,
  col,
  line,
  P,
  Page,
  row,
  Section,
  Strong,
} from '../specs/pages/page';
type Dim = { n: string; v: number[]; css: string };
const dims = tokens.vars.filter(v => v.c === 'Dimensions') as unknown as Dim[];
const named = (g: string) => dims.filter(d => d.n.startsWith(g + '/'));
const css = (d: Dim) => d.css.replace('raw:', '');
const fill = { background: c('primary'), flexShrink: 0 };
const Row = ({
  d,
  use,
  children,
}: {
  d: Dim;
  use?: string;
  children?: ReactNode;
}) => (
  <Box
    name="row"
    style={row(24, { padding: '12px 0', alignItems: 'center', ...line })}
  >
    <Strong style={{ width: 240, flexShrink: 0 }}>{d.n}</Strong>
    <P name="value" style={{ width: 72, flexShrink: 0 }}>
      {d.n === 'radius/rounded' ? 'full' : String(d.v[0])}
    </P>
    <Code name="css" style={{ width: 340, flexShrink: 0, lineHeight: '24px' }}>
      {css(d)}
    </Code>
    <Box
      name="sample"
      style={row(0, { width: 200, flexShrink: 0, alignItems: 'center' })}
    >
      {children}
    </Box>
    {use ? (
      <P name="use" style={{ flex: 1 }}>
        {use}
      </P>
    ) : null}
  </Box>
);
const USE: Record<string, string> = {
  'spacing/0': 'No gap.',
  'spacing/1': 'The smallest gap.',
  'spacing/2': 'Between tags.',
  'spacing/3': 'Between buttons, and between the fields of a form.',
  'spacing/4': 'Left and right inside card headers and dropdown items.',
  'spacing/5': 'Inside cards, and at the sides of a page section.',
  'spacing/6': 'Above and below a page section.',
  'spacing/block': 'Below each block, such as a title, a box or a table.',
  'spacing/column-gap': 'On each side of a column.',
  'control/height':
    'The height of buttons, inputs and selects at the normal size.',
  'control/padding-vertical':
    'Above and below the text of a control. The border adds 1.',
  'control/padding-horizontal':
    'Left and right of the text of a control. The border adds 1.',
  'control/border-width': 'The line around a control.',
  'radius/small': 'Small buttons and inputs, checkboxes and menu items.',
  'radius/normal': 'Buttons, inputs, tags and most parts.',
  'radius/medium': 'Medium and large buttons.',
  'radius/large': 'Boxes, cards, modals and popovers.',
  'radius/rounded': 'Pills and circles.',
};
const Bar = ({ d }: { d: Dim }) =>
  d.v[0] ? (
    <Box name={d.n} style={{ ...fill, width: d.v[0], height: 24 }} />
  ) : null;
const control = (d: Dim) =>
  d.n === 'control/height' ? (
    <Box name={d.n} style={{ ...fill, width: 24, height: d.v[0] }} />
  ) : d.n === 'control/border-width' ? (
    <Box
      name={d.n}
      style={{
        width: 96,
        height: 24,
        border: `${d.v[0]}px solid ${c('text')}`,
      }}
    />
  ) : (
    <Bar d={d} />
  );
export default kit({
  name: 'Spacing and radius',
  group: 'Foundations',
  page: 'Spacing and radius',
  sets: [],
  screens: [
    {
      name: 'Spacing and radius',
      width: 1536,
      dark: false,
      render: () => (
        <Page
          group="Foundations"
          title="Spacing and radius"
          summary="The measurements every component is built from, in the Dimensions collection. Each sample is drawn at its real size, in pixels."
        >
          <Section
            title="Spacing"
            note="Use these for the gaps and padding in auto layout."
          >
            <Box name="spacing" style={col(0)}>
              {named('spacing').map(d => (
                <Row key={d.n} d={d} use={USE[d.n]}>
                  <Bar d={d} />
                </Row>
              ))}
            </Box>
          </Section>
          <Section title="Radius" note="Use these for rounded corners.">
            <Box name="radius" style={col(0)}>
              {named('radius').map(d => (
                <Row key={d.n} d={d} use={USE[d.n]}>
                  <Box
                    name={d.n}
                    style={{
                      width: 96,
                      height: 64,
                      flexShrink: 0,
                      borderRadius: d.v[0],
                      border: `2px solid ${c('primary')}`,
                      background: c('background'),
                    }}
                  />
                </Row>
              ))}
            </Box>
          </Section>
          <Section
            title="Controls"
            note="Buttons, inputs and selects share these, so they line up in a row."
          >
            <Box name="control" style={col(0)}>
              {named('control').map(d => (
                <Row key={d.n} d={d} use={USE[d.n]}>
                  {control(d)}
                </Row>
              ))}
            </Box>
          </Section>
          <Section
            title="Font sizes"
            note="Numbered sizes run from 1, the largest, to 7. The named sizes are the ones the size prop uses."
          >
            <Box name="size" style={col(0)}>
              {named('size').map(d => (
                <Row key={d.n} d={d}>
                  <P name={d.n} style={{ fontSize: d.v[0], lineHeight: 1.5 }}>
                    Aa
                  </P>
                </Row>
              ))}
            </Box>
          </Section>
          <Section
            title="Breakpoints"
            note="The widths where a layout changes. Make a frame this wide to design for that screen."
            gap={24}
          >
            {named('breakpoint').map(d => (
              <Box key={d.n} name="breakpoint" style={col(8)}>
                <Box name="names" style={row(24)}>
                  <Strong style={{ width: 240, flexShrink: 0 }}>{d.n}</Strong>
                  <P name="value" style={{ width: 72, flexShrink: 0 }}>
                    {String(d.v[0])}
                  </P>
                  <Code name="css" style={{ flex: 1, lineHeight: '24px' }}>
                    {css(d)}
                  </Code>
                </Box>
                <Box
                  name={d.n}
                  style={{ ...fill, width: d.v[0], height: 16 }}
                />
              </Box>
            ))}
          </Section>
        </Page>
      ),
    },
  ],
});
