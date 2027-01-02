import {
  Box,
  Button,
  Buttons,
  Section,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { kit, val } from 'kit';
/** Lets one page show a phone layout: rules for narrow windows apply inside .kit-phone, rules for wide ones do not. */
function phone() {
  const w = window as any;
  if (w.__phone) return;
  w.__phone = 1;
  const fit = (list: string, px: number) =>
    list.split(',').some(q => {
      const min = q.match(/min-width:\s*([\d.]+)px/),
        max = q.match(/max-width:\s*([\d.]+)px/);
      return (
        /width/.test(q) && (!min || px >= +min[1]) && (!max || px <= +max[1])
      );
    });
  const split = (s: string) => {
    const o: string[] = [];
    let d = 0,
      c = '';
    for (const ch of s) {
      if (ch === '(') d++;
      if (ch === ')') d--;
      if (ch === ',' && !d) {
        o.push(c.trim());
        c = '';
      } else c += ch;
    }
    return [...o, c.trim()];
  };
  const go = (rules: CSSRuleList, f: (s: string) => string) => {
    for (const r of [...rules] as any[]) {
      if (r.selectorText)
        r.selectorText = split(r.selectorText).map(f).join(', ');
      else if (r.cssRules) go(r.cssRules, f);
    }
  };
  for (const sh of [...document.styleSheets]) {
    let n = 0;
    try {
      n = sh.cssRules.length;
    } catch {
      continue;
    }
    for (let i = n - 1; i >= 0; i--) {
      const r = sh.cssRules[i] as CSSMediaRule;
      const q = r.conditionText ?? '';
      if (!(r instanceof CSSMediaRule) || !/width/.test(q)) continue;
      const small = fit(q, 390),
        big = fit(q, 1440);
      if (small && !big) {
        const k = sh.insertRule(
          r.cssText.replace(/^@media[^{]+/, '@media all '),
          i + 1
        );
        go(
          (sh.cssRules[k] as CSSMediaRule).cssRules,
          s => `:where(.kit-phone) ${s}`
        );
      }
      if (big && !small)
        go(r.cssRules, s => {
          const m = s.match(/^(.*?)(::[\w-]+)?$/s)!;
          return `${m[1]}:where(:not(.kit-phone *))${m[2] ?? ''}`;
        });
    }
  }
}
const isPhone = (el: Element) =>
  innerWidth < 1024 || !!el.closest('.kit-phone');
const Ph = ({ children, h = 64 }: { children: string; h?: number }) => (
  <div
    data-kit-name="placeholder"
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: h,
      border: '1px dashed var(--bulma-border)',
      borderRadius: 6,
      fontSize: 12,
      color: 'var(--bulma-text-weak)',
    }}
  >
    {children}
  </div>
);
export default kit({
  name: 'Section',
  group: 'Layout',
  sets: [
    {
      name: 'Layout/Section',
      of: Section,
      axes: {
        size: ['default', 'medium', 'large'],
        viewport: ['desktop', 'mobile'],
      },
      cols: 'size',
      width: v => (v.viewport === 'mobile' ? 390 : 960),
      description:
        'A band of the page with room above, below and beside what it holds. Drop the content in the slot; blocks stack with the usual 24px between them.',
      render: v => {
        phone();
        return (
          <div className={v.viewport === 'mobile' ? 'kit-phone' : undefined}>
            <Section size={val(v.size)}>
              <div
                data-slot=""
                data-kit-name="children"
                style={{ display: 'flex', flexDirection: 'column', gap: 24 }}
              >
                <Ph>Block</Ph>
                <Ph>Block</Ph>
              </div>
            </Section>
          </div>
        );
      },
      code: (v, p) => (
        <Section size={val(v.size)}>{p.slot('children')}</Section>
      ),
      root: h => h.querySelector('.section'),
      slots: { children: el => el.querySelector(':scope > [data-slot]') ?? el },
      when: (p, el) => !p.bgColor && !/(^| )p[trblxy]?-/.test(el.className),
      toVariant: (p, el) => ({ viewport: isPhone(el) ? 'mobile' : 'desktop' }),
    },
  ],
  examples: [
    {
      title: 'A page section',
      width: 1000,
      note: 'A heading, a line under it and the blocks the section is about.',
      render: () => (
        <Section>
          <Title size="3">Plans for every team</Title>
          <SubTitle size="5">
            Start free. Change or cancel at any time.
          </SubTitle>
          <Box>
            Every plan includes unlimited projects, two-factor sign-in and a
            daily backup.
          </Box>
          <Buttons>
            <Button color="primary">Start for free</Button>
            <Button>Compare plans</Button>
          </Buttons>
        </Section>
      ),
    },
    {
      title: 'Bands',
      place: 'fill',
      width: 1000,
      note: 'Two sections with no gap between them. The second one has its fill set to scheme/main-bis.',
      render: () => (
        <div>
          <Section>
            <Title size="4">How it works</Title>
            <p>Connect a repository and every change gets a preview link.</p>
          </Section>
          <div
            data-kit-name="band"
            style={{ background: 'var(--bulma-scheme-main-bis)' }}
          >
            <Section>
              <Title size="4">What it costs</Title>
              <p>Nothing, for teams of up to five people.</p>
            </Section>
          </div>
        </div>
      ),
    },
  ],
  docs: {
    summary:
      'A horizontal band of a page. It adds the space around its content, so sections stacked on a page breathe evenly.',
    anatomy: [
      [
        'section',
        'The band. It fills the width of the page and adds padding on all four sides.',
      ],
      [
        'children',
        'The slot. Put headings, blocks, a Container or Columns here.',
      ],
    ],
    usage: [
      'Stack sections straight on top of each other, with no gap between them. The padding is the space.',
      'Use `viewport=mobile` in phone frames. The side padding drops from 48 to 24 pixels there, and the medium and large sizes look like the default one.',
      'For a band of another color, set the fill of the instance to scheme/main-bis or scheme/main-ter. In code that is `bgColor`.',
      '`color` tints the text inside. Set it on the text layers.',
    ],
    dos: [
      'Give each section one subject, with a heading at the top.',
      'Put a Container inside when the content should not run the full width of a wide screen.',
    ],
    donts: [
      "Don't add more padding inside to make a section taller. Use the medium or large size.",
      "Don't nest one section in another.",
    ],
    states: ['A section has no states of its own. What is inside it does.'],
    a11y: [
      'It renders as a semantic section element.',
      'Start it with a heading, so people who move by headings can find it.',
    ],
    props: ['size', 'color', 'children'],
  },
});
