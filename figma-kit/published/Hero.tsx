import {
  Button,
  Buttons,
  Container,
  Hero,
  Navbar,
  SubTitle,
  Tabs,
  Title,
} from '@allxsmith/bestax-bulma';
import { kit, val, COLORS, type KitSet, type V } from 'kit';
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
const isPhone = (el: Element) => innerWidth < 769 || !!el.closest('.kit-phone');
const all = ['default', ...COLORS, 'white', 'light', 'dark', 'black'] as const;
const Ph = ({ children }: { children: string }) => (
  <div
    data-kit-name="placeholder"
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: 52,
      border: '1px dashed currentColor',
      fontSize: 12,
    }}
  >
    {children}
  </div>
);
const full = (p: any) =>
  p.fullheightWithNavbar || /^fullheight/.test(p.size ?? '');
const plain = (p: any) => !p.bgColor;
const set = (
  name: string,
  description: string,
  axes: KitSet['axes'],
  width: number,
  when: KitSet['when'],
  props: (v: V) => object,
  cls?: string
): KitSet => ({
  name: 'Layout/Hero/' + name,
  of: Hero,
  when,
  description,
  axes,
  cols: 'color',
  width,
  root: h => h.querySelector('.hero'),
  render: v => {
    phone();
    return (
      <div className={cls}>
        <Hero color={val(v.color)} {...props(v)}>
          <Hero.Head>
            <Ph>Head</Ph>
          </Hero.Head>
          <Hero.Body>
            <div
              data-slot=""
              data-kit-name="body"
              style={{ display: 'block', flexGrow: 1 }}
            >
              <Title>Bread by seven</Title>
              <SubTitle>Order tonight, pick it up on your way in.</SubTitle>
            </div>
          </Hero.Body>
          <Hero.Foot>
            <Ph>Foot</Ph>
          </Hero.Foot>
        </Hero>
      </div>
    );
  },
  code: (v, p) => (
    <Hero color={val(v.color)} {...props(v)}>
      {p.on('hasHead') && <Hero.Head>{p.slot('head')}</Hero.Head>}
      <Hero.Body>{p.slot('body')}</Hero.Body>
      {p.on('hasFoot') && <Hero.Foot>{p.slot('foot')}</Hero.Foot>}
    </Hero>
  ),
  slots: {
    head: '.hero-head',
    body: el =>
      el.querySelector('.hero-body > [data-slot]') ??
      el.querySelector('.hero-body'),
    foot: '.hero-foot',
  },
  show: {
    hasHead: { sel: '.hero-head', def: false },
    hasFoot: { sel: '.hero-foot', def: false },
  },
});
export default kit({
  name: 'Hero',
  group: 'Layout',
  sets: [
    set(
      'Default',
      'A large banner with a title. Fill the body slot, and turn on the head for a navbar or the foot for tabs.',
      { color: all, size: ['default', 'small', 'medium', 'large'] },
      680,
      (p, el) => plain(p) && !full(p) && !isPhone(el),
      v => ({ size: val(v.size) })
    ),
    set(
      'Fullheight',
      'The banner that fills the first screen, shown at 900 pixels high. `fullheight-with-navbar` leaves room for a 52 pixel navbar above it.',
      { color: all, size: ['fullheight', 'fullheight-with-navbar'] },
      680,
      (p, el) => plain(p) && full(p) && !isPhone(el),
      v => ({
        size: v.size,
        style: { minHeight: 0, height: v.size === 'fullheight' ? 900 : 848 },
      })
    ),
    set(
      'Mobile',
      'The banner on a phone. Medium and large look like the default size there.',
      { color: all, size: ['default', 'small'] },
      390,
      (p, el) => plain(p) && !full(p) && isPhone(el),
      v => ({ size: val(v.size) }),
      'kit-phone'
    ),
  ],
  examples: [
    {
      title: 'A landing page',
      width: 1000,
      note: 'The title says what the product does, and one button starts it.',
      render: () => (
        <Hero color="primary" size="medium">
          <Hero.Body>
            <div
              data-slot=""
              data-kit-name="body"
              style={{ display: 'block', flexGrow: 1 }}
            >
              <Container textAlign="centered">
                <Title>Ship the roadmap, not the meeting</Title>
                <SubTitle>
                  Plans, tasks and releases in one shared view.
                </SubTitle>
                <Buttons isCentered>
                  <Button color="white">Start for free</Button>
                </Buttons>
              </Container>
            </div>
          </Hero.Body>
        </Hero>
      ),
    },
    {
      title: 'With a navbar and tabs',
      width: 1000,
      note: 'The head holds the navbar and the foot holds the tabs. Both take the color of the hero.',
      render: () => (
        <Hero color="link">
          <Hero.Head>
            <Navbar data-kit-raw="" aria-label="Site">
              <Navbar.Brand style={{ height: 52 }}>
                <Navbar.Item href="#">
                  <strong style={{ color: 'inherit' }}>Fernhill</strong>
                </Navbar.Item>
              </Navbar.Brand>
              <Navbar.Menu>
                <Navbar.End>
                  <Navbar.Item href="#">Guides</Navbar.Item>
                  <Navbar.Item href="#">Pricing</Navbar.Item>
                  <Navbar.Item href="#">Sign in</Navbar.Item>
                </Navbar.End>
              </Navbar.Menu>
            </Navbar>
          </Hero.Head>
          <Hero.Body>
            <div
              data-slot=""
              data-kit-name="body"
              style={{ display: 'block', flexGrow: 1 }}
            >
              <Container>
                <Title>Documentation</Title>
                <SubTitle>Guides, references and examples.</SubTitle>
              </Container>
            </div>
          </Hero.Body>
          <Hero.Foot>
            <Tabs boxed style={{ height: 41 }} data-kit-raw="">
              <ul>
                <Tabs.Item active>
                  <a>Overview</a>
                </Tabs.Item>
                <Tabs.Item>
                  <a>Guides</a>
                </Tabs.Item>
                <Tabs.Item>
                  <a>Reference</a>
                </Tabs.Item>
              </ul>
            </Tabs>
          </Hero.Foot>
        </Hero>
      ),
    },
    {
      title: 'A page header',
      width: 1000,
      place: 'fill',
      note: 'The small size with no color works as the top of an inside page.',
      render: () => (
        <Hero size="small">
          <Hero.Body>
            <div
              data-slot=""
              data-kit-name="body"
              style={{ display: 'block', flexGrow: 1 }}
            >
              <Title size="3">Team members</Title>
              <SubTitle size="5">14 people, 3 invitations waiting</SubTitle>
            </div>
          </Hero.Body>
        </Hero>
      ),
    },
  ],
  docs: {
    summary:
      'A full-width banner that opens a page with a title and, if you like, a navbar above it and tabs below.',
    anatomy: [
      ['hero', 'The colored band. Set it to fill the width of the page.'],
      [
        'head',
        'Optional, at the top. Turn it on with `hasHead`. Made for a Navbar.',
      ],
      ['body', 'The slot with the title. Its padding comes from `size`.'],
      [
        'foot',
        'Optional, at the bottom. Turn it on with `hasFoot`. Made for Tabs.',
      ],
    ],
    usage: [
      'Default holds the small, normal, medium and large sizes. Fullheight fills the window. Mobile is the same component in a phone frame.',
      'The title, the subtitle, a navbar and tabs take the color of the hero by themselves in code. In Figma, set the text color of what you drop in to match the title.',
      'For a fill that is not a Bulma color, use the default color and set the fill of the instance. In code that is `bgColor`.',
    ],
    dos: [
      'Use one hero, at the top of the page.',
      'Put a Container in the body so the title lines up with the sections below.',
    ],
    donts: [
      "Don't put a form or a long text in a hero.",
      "Don't use a fullheight hero on an inside page. People came for what is below it.",
    ],
    states: [
      'A hero has no states of its own. The navbar, tabs and buttons in it have theirs.',
    ],
    a11y: [
      'It renders as a section. That is a landmark only once it has a name, so name it in code if it should be one.',
      'Use real headings for the title, and only one level 1 heading on the page.',
      'A fullheight hero must still let people reach and see what comes after it with the keyboard.',
    ],
    props: ['color', 'size', 'fullheightWithNavbar', 'bgColor', 'as'],
  },
});
