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
const W: Record<string, number> = {
  light: 300,
  normal: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
  extrabold: 800,
};
const px = (v: number) => String(Math.round(v * 100) / 100);
type Style = {
  n: string;
  fam: string;
  w: string;
  size: number;
  sv: string | null;
  lh: number;
};
const styles = tokens.text as Style[];
const named = (g: string) => styles.filter(s => s.n.startsWith(g + '/'));
const vars = tokens.vars.filter(v => v.c === 'Typography');
const look = (s: Style) => ({
  fontFamily: c(s.fam === 'Inter' ? 'family-primary' : 'family-code'),
  fontSize: s.size,
  fontWeight: W[s.w],
  lineHeight: s.lh / 100,
  color: c(s.n.startsWith('Title') ? 'text-strong' : 'text'),
});
const Facts = ({ s }: { s: Style }) => (
  <Box name="facts" style={col(4, { width: 340, flexShrink: 0 })}>
    <Strong>{s.n}</Strong>
    <P
      name="values"
      style={{ color: c('text-weak') }}
    >{`${s.size} on ${px((s.size * s.lh) / 100)}, ${s.w}${s.sv ? ', ' + s.sv : ''}`}</P>
  </Box>
);
const Row = ({ s, sample }: { s: Style; sample: string }) => (
  <Box
    name={s.n}
    style={row(32, { padding: '16px 0', alignItems: 'center', ...line })}
  >
    <Facts s={s} />
    <p
      data-kit-name="sample"
      data-kit-title={s.n.startsWith('Title') || undefined}
      style={{ flex: 1, minWidth: 0, ...look(s) }}
    >
      {sample}
    </p>
  </Box>
);
const Table = ({ g, sample }: { g: string; sample: string }) => (
  <Box name={g} style={col(0)}>
    {named(g).map(s => (
      <Row key={s.n} s={s} sample={sample} />
    ))}
  </Box>
);
export default kit({
  name: 'Typography',
  group: 'Foundations',
  page: 'Typography',
  sets: [],
  screens: [
    {
      name: 'Typography',
      width: 1440,
      dark: false,
      render: () => (
        <Page
          group="Foundations"
          title="Typography"
          summary="Inter for everything people read, Inconsolata for code. Each style below is drawn with itself, with its size, line height and weight beside it."
        >
          <Section
            title="Which style to use"
            note="Title and Subtitle match the Title and SubTitle components, so is-1 is size 1 in code. Text has every other size and weight: start from Text/size-6/normal, the body size. Code is for anything someone would type or copy."
          />
          <Section title="Title">
            <Table g="Title" sample="Plan the week with your team" />
          </Section>
          <Section title="Subtitle">
            <Table g="Subtitle" sample="See who is free and what is due" />
          </Section>
          <Section
            title="Text"
            note="Seven sizes in four weights. The number is the size, where 1 is the largest."
          >
            <Box name="Text" style={col(0)}>
              {[1, 2, 3, 4, 5, 6, 7].map(i => (
                <Box
                  key={i}
                  name={'size-' + i}
                  style={row(24, {
                    padding: '16px 0',
                    alignItems: 'flex-end',
                    ...line,
                  })}
                >
                  {named('Text/size-' + i).map(s => (
                    <Box
                      key={s.n}
                      name={s.n}
                      style={col(8, { flex: 1, minWidth: 0 })}
                    >
                      <P name="sample" style={look(s)}>
                        Invoice sent
                      </P>
                      <Strong style={{ fontSize: 16 }}>{s.n}</Strong>
                      <P
                        name="values"
                        style={{ color: c('text-weak') }}
                      >{`${s.size} on ${px((s.size * s.lh) / 100)}`}</P>
                    </Box>
                  ))}
                </Box>
              ))}
            </Box>
          </Section>
          <Section title="Code">
            <Table g="Code" sample="npm install @allxsmith/bestax-bulma" />
          </Section>
          <Section
            title="Families and weights"
            note="These are the variables behind the styles, in the Typography collection. Change family/primary and every style except Code follows."
          >
            <Box name="variables" style={col(0)}>
              {vars.map(v => {
                const fam = v.n.startsWith('family');
                return (
                  <Box
                    key={v.n}
                    name="row"
                    style={row(32, {
                      padding: '16px 0',
                      alignItems: 'center',
                      ...line,
                    })}
                  >
                    <Strong style={{ width: 200, flexShrink: 0 }}>{v.n}</Strong>
                    <P name="value" style={{ width: 108, flexShrink: 0 }}>
                      {String(v.v[0])}
                    </P>
                    <Code
                      name="css"
                      style={{ width: 280, flexShrink: 0, lineHeight: '24px' }}
                    >
                      {v.css}
                    </Code>
                    <P
                      name={v.n}
                      style={{
                        flex: 1,
                        fontSize: 24,
                        lineHeight: 1.5,
                        fontFamily: c(
                          v.n === 'family/code'
                            ? 'family-code'
                            : 'family-primary'
                        ),
                        fontWeight: fam ? 400 : Number(v.v[0]),
                      }}
                    >
                      Plan the week with your team
                    </P>
                  </Box>
                );
              })}
            </Box>
          </Section>
        </Page>
      ),
    },
  ],
});
