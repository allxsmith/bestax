import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { Button, Group, Paragraph, Stack } from '@allxsmith/bestax-bulma';
import {
  ThinkingMark,
  type ThinkingMarkProps,
  type ThinkingMarkShape,
} from './ThinkingMark';

// The art: bestax's logo and marks invented for these stories. Each is five
// nested layers in a 400 by 400 box, so a morph carries each layer into the
// next mark's matching one.

const CENTER = 200;
const RADII = [190, 154.4, 118.75, 83.1, 47.5];
const fixed = (value: number) => value.toFixed(2);

type Point = [number, number];

const regular = (radius: number, sides: number, turn: number): Point[] =>
  Array.from({ length: sides }, (_, index) => {
    const angle = ((turn + (360 / sides) * index) * Math.PI) / 180;
    return [
      CENTER + radius * Math.cos(angle),
      CENTER + radius * Math.sin(angle),
    ];
  });

const polygon = (points: Point[]) =>
  `M${points.map(([x, y]) => `${fixed(x)} ${fixed(y)}`).join(' L')} Z`;

/** A polygon with its corners rounded by quadratic curves. */
const rounded = (points: Point[], corner: number) => {
  const toward = (from: Point, to: Point): Point => {
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const length = Math.hypot(dx, dy);
    const share = Math.min(corner, length / 2) / length;
    return [from[0] + dx * share, from[1] + dy * share];
  };
  return `${points
    .map((point, index) => {
      const before = toward(
        point,
        points[(index - 1 + points.length) % points.length]
      );
      const after = toward(point, points[(index + 1) % points.length]);
      return `${index === 0 ? 'M' : 'L'}${fixed(before[0])} ${fixed(before[1])} Q${fixed(point[0])} ${fixed(point[1])} ${fixed(after[0])} ${fixed(after[1])}`;
    })
    .join(' ')} Z`;
};

const circle = (radius: number) =>
  `M${fixed(CENTER - radius)} ${CENTER} A${fixed(radius)} ${fixed(radius)} 0 1 0 ${fixed(CENTER + radius)} ${CENTER} A${fixed(radius)} ${fixed(radius)} 0 1 0 ${fixed(CENTER - radius)} ${CENTER} Z`;

const layered = (
  fills: string[],
  outline: (radius: number) => string
): ThinkingMarkShape => ({
  viewBox: '0 0 400 400',
  paths: RADII.map((radius, index) => ({
    d: outline(radius),
    fill: fills[index],
  })),
});

const LOGO_FILLS = ['#08519c', '#bdd7e7', '#6baed6', '#3182bd', '#08519c'];

/** bestax's logo: the five hexagons of `logo.svg`, as paths. */
const LOGO = layered(LOGO_FILLS, radius => polygon(regular(radius, 6, -90)));

/**
 * The logo gone soft: its hexagons with each corner pulled in or out by
 * `reach` and rounded off.
 */
const softLogo = (reach: number[], corner: number) =>
  layered(LOGO_FILLS, radius =>
    rounded(
      regular(radius * 0.93, 6, -90).map(([x, y], index): Point => [
        CENTER + (x - CENTER) * reach[index],
        CENTER + (y - CENTER) * reach[index],
      ]),
      radius * corner
    )
  );

/** The logo and two soft takes on it, for a mark that squishes and morphs. */
const SQUISHY_LOGO = [
  LOGO,
  softLogo([1.05, 0.9, 1.03, 0.93, 1.06, 0.9], 0.34),
  softLogo([0.91, 1.05, 0.9, 1.04, 0.92, 1.03], 0.5),
];
const ORB = layered(
  ['#00796b', '#b2dfdb', '#4db6ac', '#00a693', '#00695c'],
  radius => circle(radius * 0.92)
);
const TILE = layered(
  ['#4a3aa8', '#d9d2f7', '#9b8ae6', '#6a55d4', '#3f2f96'],
  radius => rounded(regular(radius * 0.98, 4, -45), radius * 0.32)
);
const PEAK = layered(
  ['#c2410c', '#fde2c8', '#f59e5b', '#ea7a2e', '#b23a0a'],
  radius =>
    rounded(
      regular(radius * 1.05, 3, -90).map(([x, y]): Point => [
        x,
        y + radius * 0.18,
      ]),
      radius * 0.3
    )
);
/** A one-color mark, which takes the text's color. */
const PEBBLE: ThinkingMarkShape = {
  viewBox: '0 0 400 400',
  paths: [{ d: rounded(regular(170, 5, -90), 70) }],
};

const SHAPES = [LOGO, ORB, TILE, PEAK];

/** A shape as an image's address, for the series that take pictures. */
const asImage = (shape: ThinkingMarkShape) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${shape.viewBox}">${shape.paths
      .map(path => `<path d="${path.d}" fill="${path.fill}"/>`)
      .join('')}</svg>`
  )}`;

// The Storybook's own copies of the logo, which it serves under /img/.
const LOGO_SVG = '/img/logo.svg';
const LOGO_PNG = '/img/logo.png';
const IMAGES = [LOGO_PNG, asImage(ORB), asImage(TILE), asImage(PEAK)];

/** Marks side by side, each with what it shows written under it. */
const Sheet = ({
  marks,
  ...shared
}: ThinkingMarkProps & {
  marks: [name: string, props: ThinkingMarkProps][];
}) => (
  <Group gap="5" flexWrap="wrap" alignItems="flex-start">
    {marks.map(([name, props]) => (
      <Stack key={name} gap="2" alignItems="center">
        <ThinkingMark size="large" {...shared} {...props} />
        <Paragraph textSize="7">{name}</Paragraph>
      </Stack>
    ))}
  </Group>
);

const meta: Meta<typeof ThinkingMark> = {
  title: 'AI/ThinkingMark',
  component: ThinkingMark,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Animates your logo while the assistant thinks. Give it one image, an element or a series of frames; the effects run together, and a series changes frame by its transition, where frames given as shapes truly change shape. It finishes its loop and settles on the first frame when it stops, holds still under reduced motion, and is decoration unless it has a label. Styled by the AI kit’s stylesheet.',
      },
    },
  },
  args: {
    src: LOGO_SVG,
    size: 'large',
  },
  argTypes: {
    src: {
      control: 'text',
      description: 'The mark as one image: its URL',
    },
    children: {
      control: false,
      description: 'The mark as an element, such as an inline SVG',
    },
    frames: {
      control: false,
      description:
        'The mark as a series: image URLs, shapes or elements, shown one after another',
    },
    effects: {
      control: 'check',
      options: [
        'spin',
        'turn',
        'squish',
        'pop-y',
        'pop-x',
        'collapse',
        'pulse',
        'fade',
        'blur',
        'fuzz',
        'fan',
        'flow',
      ],
      description:
        'How the mark moves: any set, run together (default squish and turn)',
    },
    transition: {
      control: 'inline-radio',
      options: ['morph', 'goo', 'blur', 'swap'],
      description:
        'How a frame of a series becomes the next (morph needs shapes)',
    },
    duration: {
      control: { type: 'range', min: 1000, max: 8000, step: 100 },
      description: 'One loop of the effects, in milliseconds (1000 at least)',
    },
    interval: {
      control: { type: 'range', min: 500, max: 4000, step: 100 },
      description:
        'How long each frame of a series has, in milliseconds (default half the duration)',
    },
    isActive: {
      control: 'boolean',
      description:
        'Whether it’s moving; false finishes the loop and settles on the first frame',
    },
    size: {
      control: 'inline-radio',
      options: [undefined, 'small', 'medium', 'large'],
      description: 'The mark’s size, on Icon’s scale',
    },
    label: {
      control: 'text',
      description:
        'Names the mark and makes it an image; left out, it’s decoration',
    },
  },
};

export default meta;
type Story = StoryObj<typeof ThinkingMark>;

/** The logo with the default effects, a gentle squish and turn. */
export const Default: Story = {};

/** Beside the words that carry the state, where it's decoration. */
export const BesideText: Story = {
  render: args => (
    <Group gap="2" alignItems="center">
      <ThinkingMark {...args} size={undefined} />
      <Paragraph>Thinking…</Paragraph>
    </Group>
  ),
};

/** Each effect on its own. */
export const Effects: Story = {
  render: args => (
    <Sheet
      {...args}
      marks={[
        ['spin', { effects: ['spin'] }],
        ['turn', { effects: ['turn'] }],
        ['squish', { effects: ['squish'] }],
        ['pop-y', { effects: ['pop-y'] }],
        ['pop-x', { effects: ['pop-x'] }],
        ['collapse', { effects: ['collapse'] }],
        ['pulse', { effects: ['pulse'] }],
        ['fade', { effects: ['fade'] }],
        ['blur', { effects: ['blur'] }],
        ['fuzz', { effects: ['fuzz'] }],
        ['flow', { src: undefined, frames: [LOGO], effects: ['flow'] }],
      ]}
    />
  ),
};

/** Effects that go well together. */
export const Combinations: Story = {
  render: args => (
    <Sheet
      {...args}
      marks={[
        ['squish + turn', { effects: ['squish', 'turn'] }],
        ['spin + squish', { effects: ['spin', 'squish'] }],
        ['spin + pulse', { effects: ['spin', 'pulse'] }],
        ['pop-y + pop-x', { effects: ['pop-y', 'pop-x'] }],
        ['collapse + spin', { effects: ['collapse', 'spin'] }],
        ['collapse + fade', { effects: ['collapse', 'fade'] }],
        ['turn + blur', { effects: ['turn', 'blur'] }],
        [
          'flow + turn',
          { src: undefined, frames: [LOGO], effects: ['flow', 'turn'] },
        ],
      ]}
    />
  ),
};

/**
 * A one-color mark, given as a shape with no fill, takes the text's color.
 * `fan` suits a mark like this: faint copies open from below it like a hand
 * of cards.
 */
export const OneColor: Story = {
  args: { src: undefined, frames: [PEBBLE] },
  render: args => (
    <Sheet
      {...args}
      marks={[
        ['squish + turn', {}],
        ['fan', { effects: ['fan'] }],
        ['flow', { effects: ['flow'] }],
        ['in a color', { effects: ['flow', 'turn'], textColor: 'primary' }],
      ]}
    />
  ),
};

/**
 * A series of shapes truly changes shape: each outline becomes the next
 * one's, layer by layer, and the colors mix on the way. Effects run over it.
 */
export const ShapeSeries: Story = {
  args: { src: undefined, frames: SHAPES },
  render: args => (
    <Sheet
      {...args}
      marks={[
        ['morph', { effects: [] }],
        ['morph + turn', { effects: ['turn'] }],
        ['morph + spin', { effects: ['spin'] }],
        ['morph + flow', { effects: ['flow'] }],
        ['morph + squish', { effects: ['squish'] }],
      ]}
    />
  ),
};

/**
 * bestax's logo as a soft, squishy mark: the hexagons morph into rounder
 * takes on themselves and back while the outline ripples and the whole
 * mark squishes. The frames are the logo's own shapes and colors.
 */
export const SquishyLogo: Story = {
  args: {
    src: undefined,
    frames: SQUISHY_LOGO,
    effects: ['squish', 'flow'],
    duration: 2800,
  },
  render: args => (
    <Stack gap="5" alignItems="flex-start">
      <Group gap="5" alignItems="center">
        <ThinkingMark {...args} size="small" />
        <ThinkingMark {...args} size={undefined} />
        <ThinkingMark {...args} size="medium" />
        <ThinkingMark {...args} size="large" />
      </Group>
      <Group gap="2" alignItems="center">
        <ThinkingMark {...args} size={undefined} />
        <Paragraph>Thinking…</Paragraph>
      </Group>
    </Stack>
  ),
};

/**
 * A series of images can't change shape, so one melts into the next (`goo`),
 * goes out of focus as the next comes in (`blur`), or shrinks away as the
 * next pops in (`swap`).
 */
export const ImageSeries: Story = {
  args: { src: undefined, frames: IMAGES },
  render: args => (
    <Sheet
      {...args}
      marks={[
        ['goo', { transition: 'goo', effects: [] }],
        ['goo + squish', { transition: 'goo', effects: ['squish'] }],
        ['blur', { transition: 'blur', effects: [] }],
        ['blur + turn', { transition: 'blur', effects: ['turn'] }],
        ['swap', { transition: 'swap', effects: [] }],
      ]}
    />
  ),
};

/** The sizes of Bulma's icon: small, the default, medium and large. */
export const Sizes: Story = {
  render: args => (
    <Group gap="4" alignItems="center">
      <ThinkingMark {...args} size="small" />
      <ThinkingMark {...args} size={undefined} />
      <ThinkingMark {...args} size="medium" />
      <ThinkingMark {...args} size="large" />
    </Group>
  ),
};

/** A slow loop and a quick one, and a series that lingers on each frame. */
export const Pacing: Story = {
  render: args => (
    <Sheet
      {...args}
      marks={[
        ['6 seconds', { duration: 6000 }],
        ['the default, 3.2', {}],
        ['1 second, the least', { duration: 1000 }],
        [
          'a frame every 3 seconds',
          { src: undefined, frames: SHAPES, effects: [], interval: 3000 },
        ],
      ]}
    />
  ),
};

/**
 * `isActive` starts and stops it. Stopped, each mark finishes the loop it's
 * in, the series goes back to its first frame, and it holds still there.
 */
export const Stopping: Story = {
  render: function StoppingStory(args) {
    const [isActive, setActive] = useState(true);
    return (
      <Stack gap="4" alignItems="flex-start">
        <Button size="small" onClick={() => setActive(now => !now)}>
          {isActive ? 'Stop' : 'Start'}
        </Button>
        <Sheet
          {...args}
          isActive={isActive}
          marks={[
            ['squish + turn', {}],
            ['spin', { effects: ['spin'] }],
            ['pop-y + pop-x', { effects: ['pop-y', 'pop-x'] }],
            ['morph', { src: undefined, frames: SHAPES, effects: ['turn'] }],
            [
              'goo',
              {
                src: undefined,
                frames: IMAGES,
                transition: 'goo',
                effects: [],
              },
            ],
          ]}
        />
      </Stack>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Stop' }));
    await expect(
      canvas.getByRole('button', { name: 'Start' })
    ).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Start' }));
  },
};

/**
 * What a reader who asked for reduced motion sees: every mark still on its
 * first frame, whatever its effects. This story answers the media query for
 * the browser, so it shows without changing a system setting.
 */
export const ReducedMotion: Story = {
  render: function ReducedMotionStory(args) {
    const [ready, setReady] = useState(false);
    useEffect(() => {
      const original = window.matchMedia;
      window.matchMedia = (query: string) =>
        /prefers-reduced-motion/.test(query)
          ? ({
              ...original.call(window, query),
              matches: true,
              media: query,
              addEventListener: () => {},
              removeEventListener: () => {},
            } as MediaQueryList)
          : original.call(window, query);
      // The marks mount once the story's media query is in place.
      setReady(true);
      return () => {
        window.matchMedia = original;
      };
    }, []);
    if (!ready) return <></>;
    return (
      <Sheet
        {...args}
        marks={[
          ['squish + turn', {}],
          ['spin + pulse', { effects: ['spin', 'pulse'] }],
          ['fan', { src: undefined, frames: [PEBBLE], effects: ['fan'] }],
          ['morph', { src: undefined, frames: SHAPES, effects: ['flow'] }],
          [
            'swap',
            {
              src: undefined,
              frames: IMAGES,
              transition: 'swap',
              effects: [],
            },
          ],
        ]}
      />
    );
  },
};

/** On its own, a label names it: an image called "Thinking". */
export const WithLabel: Story = {
  args: { label: 'Thinking' },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole('img', { name: 'Thinking' })
    ).toBeInTheDocument();
  },
};

/** An element as the mark: an inline SVG drawn in the text's color. */
export const AnElement: Story = {
  args: { src: undefined, effects: ['pulse', 'turn'] },
  render: args => (
    <ThinkingMark {...args} textColor="link">
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2 14.6 9.4 22 12 14.6 14.6 12 22 9.4 14.6 2 12 9.4 9.4Z" />
      </svg>
    </ThinkingMark>
  ),
};
