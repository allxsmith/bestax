import {
  Box,
  Container,
  Section,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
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
  name: 'Container',
  group: 'Layout',
  sets: [
    {
      name: 'Layout/Container',
      of: Container,
      axes: {
        fluid: ['false', 'true'],
        breakpoint: ['default', 'widescreen', 'desktop', 'tablet'],
      },
      cols: 'breakpoint',
      width: 1440,
      description:
        'Centers its content and stops it growing too wide. The width shown is the widest it gets on a 1440px page.',
      render: v => (
        <Container
          fluid={v.fluid === 'true'}
          {...(v.breakpoint === 'default'
            ? {}
            : { breakpoint: v.breakpoint as 'tablet', isMax: true })}
        >
          <div
            data-slot=""
            data-kit-name="children"
            style={{ display: 'flex', flexDirection: 'column', gap: 24 }}
          >
            <Ph>Block</Ph>
            <Ph>Block</Ph>
          </div>
        </Container>
      ),
      slots: { children: el => el.querySelector(':scope > [data-slot]') ?? el },
      when: (p, el) => !p.bgColor && !/(^| )p[trblxy]?-/.test(el.className),
      toVariant: (p, el) => {
        const w = Math.round(el.getBoundingClientRect().width);
        return {
          fluid: String(!!p.fluid),
          breakpoint: p.fluid
            ? 'default'
            : w === 1152
              ? 'widescreen'
              : w === 960
                ? 'desktop'
                : w === 705
                  ? 'tablet'
                  : 'default',
        };
      },
    },
  ],
  examples: [
    {
      title: 'Inside a section',
      width: 1000,
      note: 'The section is the full-width band. The container keeps its content in line with the rest of the page.',
      render: () => (
        <Section>
          <Container>
            <Title size="3">Built for small teams</Title>
            <SubTitle size="5">
              Everything you need to plan, build and ship, in one place.
            </SubTitle>
            <Box>New this month: shared calendars for every project.</Box>
          </Container>
        </Section>
      ),
    },
    {
      title: 'A narrow reading width',
      width: 1000,
      note: 'breakpoint=tablet stops the container at 705 pixels, a good line length for text.',
      render: () => (
        <Container breakpoint="tablet" isMax>
          <Title size="4">Why we moved to weekly releases</Title>
          <p>
            Smaller changes are easier to check and easier to undo. Since spring
            every change that passes review goes out on Thursday, and the
            release notes write themselves from the merged work.
          </p>
        </Container>
      ),
    },
  ],
  docs: {
    summary:
      'Centers content on the page and caps its width, so lines do not grow too long on a wide screen.',
    anatomy: [
      [
        'container',
        'The centered box. It has no background and no padding, except when `fluid`.',
      ],
      ['children', 'The slot for headings, text, Columns and other blocks.'],
    ],
    usage: [
      'Widths: default is 1344 pixels on a 1440 page, widescreen 1152, desktop 960 and tablet 705. In code the last three are `breakpoint` with `isMax`.',
      'On a narrower page the container fills the width. Set the instance to fill there.',
      'With `fluid` it runs the full width with 32 pixels on each side, whatever the breakpoint.',
      'Without `isMax`, `breakpoint`, `widescreen` and `fullhd` only change when the container starts to have side margins on windows below 1408 pixels.',
    ],
    dos: [
      'Use the same container width in every section of a page.',
      'Center it in its parent.',
    ],
    donts: [
      "Don't put a container inside a container.",
      "Don't use it to space blocks apart. Section and Stack do that.",
    ],
    states: ['A container has no states of its own.'],
    a11y: [
      'It renders as a plain div, which adds nothing for a screen reader. In code, `as` makes it a landmark such as main.',
    ],
    props: ['fluid', 'breakpoint', 'isMax', 'widescreen', 'fullhd', 'as'],
  },
});
