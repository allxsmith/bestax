import { Group, Paragraph } from '@allxsmith/bestax-bulma';
import { ThinkingMark } from '@allxsmith/bestax-ai';
import { kit, val } from 'kit';
// bestax's logo as shapes: five hexagons, one inside the other
const hexagon = (r: number) =>
  'M' +
  [0, 1, 2, 3, 4, 5]
    .map(i => {
      const a = ((-90 + 60 * i) * Math.PI) / 180;
      return `${(200 + r * Math.cos(a)).toFixed(2)} ${(200 + r * Math.sin(a)).toFixed(2)}`;
    })
    .join(' L') +
  ' Z';
const LOGO = {
  viewBox: '0 0 400 400',
  paths: [190, 154.4, 118.75, 83.1, 47.5].map((r, i) => ({
    d: hexagon(r),
    fill: ['#08519c', '#bdd7e7', '#6baed6', '#3182bd', '#08519c'][i],
  })),
};
/** A mark in one color: six petals. */
const petal = (a: number) => {
  const at = (d: number) =>
    `${(200 + 245 * Math.cos(((a + d) * Math.PI) / 180)).toFixed(1)} ${(200 + 245 * Math.sin(((a + d) * Math.PI) / 180)).toFixed(1)}`;
  return `M200 200 C${at(-26)} ${at(26)} 200 200 Z`;
};
const FLOWER = {
  viewBox: '0 0 400 400',
  paths: [{ d: [-90, -30, 30, 90, 150, 210].map(petal).join(' ') }],
};
export default kit({
  name: 'ThinkingMark',
  group: 'AI kit',
  sets: [
    {
      name: 'AI/ThinkingMark',
      code: (_v, p) => ({ frames: undefined, children: p.slot('children') }),
      of: ThinkingMark,
      description:
        'Your logo, moving while the assistant thinks. Figma shows it at rest, on its first frame.',
      axes: { size: ['normal', 'small', 'medium', 'large'] },
      render: v => (
        <ThinkingMark
          size={v.size === 'normal' ? undefined : val(v.size)}
          frames={[LOGO]}
        />
      ),
      slots: { children: '.thinking-mark-frame' },
    },
  ],
  examples: [
    {
      title: 'Beside the words',
      note: 'The words carry the state. The mark is decoration.',
      render: () => (
        <Group gap="2" alignItems="center">
          <ThinkingMark frames={[LOGO]} />
          <Paragraph>Thinking…</Paragraph>
        </Group>
      ),
    },
    {
      title: 'Sizes',
      render: () => (
        <Group gap="4" alignItems="center">
          <ThinkingMark size="small" frames={[LOGO]} />
          <ThinkingMark frames={[LOGO]} />
          <ThinkingMark size="medium" frames={[LOGO]} />
          <ThinkingMark size="large" frames={[LOGO]} />
        </Group>
      ),
    },
    {
      title: 'One color',
      note: 'A mark given as a single shape with no fill takes the color of the text.',
      render: () => (
        <Group gap="4" alignItems="center">
          <ThinkingMark size="large" frames={[FLOWER]} />
          <ThinkingMark size="large" textColor="primary" frames={[FLOWER]} />
        </Group>
      ),
    },
  ],
  docs: {
    summary: 'Animates your logo while the assistant thinks.',
    anatomy: [
      [
        'mark',
        'Your logo, in the `children` slot. In code it is an image (`src`), an element (`children`) or a series (`frames`).',
      ],
    ],
    usage: [
      'Put it next to words that say what is happening, such as "Thinking…".',
      'Swap the slot for your own logo. Keep it square.',
      'The motion is made in code. `effects` combines any of spin, turn, squish, pop-y, pop-x, collapse, pulse, fade, blur, fuzz, fan and flow. Squish and turn are the default.',
      'For a series of frames, `transition` sets how one becomes the next: morph, goo, blur or swap.',
      'Name the effects in a note beside the design, so the developer knows which to use.',
    ],
    dos: [
      'Use a simple mark that still reads at 16 pixels.',
      'Use the small or normal size in a line of text.',
    ],
    donts: [
      "Don't use it as the only sign that work is going on.",
      "Don't put several moving marks in one view.",
    ],
    states: [
      'Moving is `isActive`. Turned off, the mark finishes its loop and settles on the first frame, which is what the kit shows.',
      'The sizes are 16, 24, 32 and 48 pixels for small, normal, medium and large.',
    ],
    a11y: [
      'It is decoration and hidden from screen readers, since the words beside it say what is happening.',
      'With a `label` it becomes an image with that name. Use one when no words stand beside it.',
      'For people who ask for reduced motion it holds still on its first frame.',
      'A loop takes a second at least, so nothing flashes more than three times a second.',
    ],
    props: [
      'src',
      'children',
      'frames',
      'effects',
      'transition',
      'duration',
      'interval',
      'isActive',
      'size',
      'label',
    ],
  },
});
