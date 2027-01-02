import {
  Reveal,
  Box,
  Button,
  Card,
  Column,
  Columns,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { kit, type V } from 'kit';
const kinds = [
  'fade-up',
  'fade',
  'fade-down',
  'slide-left',
  'slide-right',
  'zoom',
  'flip',
] as const;
const MOVE: Record<string, [number, number]> = {
  'fade-up': [0, 24],
  'fade-down': [0, -24],
  'slide-left': [64, 0],
  'slide-right': [-64, 0],
};
/** Holds one reveal still, its content in a layer of its own that can take the slot. Before it is seen it has no opacity at all. Here it keeps a third, so it can be found, and it stands where the movement starts. */
const hold = (e: HTMLElement, on: boolean, kind: string) => {
  const slot = document.createElement('div');
  slot.setAttribute('data-slot', '');
  slot.setAttribute('data-kit-name', 'content');
  e.style.transition = 'none';
  slot.append(...e.childNodes);
  e.append(slot);
  if (on) return;
  slot.style.opacity = '.3';
  const [x, y] = MOVE[kind] ?? [0, 0];
  if (kind === 'zoom') e.style.padding = '0 4%';
  else if (x || y) {
    e.style.height = e.offsetHeight + 'px';
    e.style.position = 'relative';
    Object.assign(slot.style, {
      position: 'absolute',
      width: '100%',
      left: x + 'px',
      top: y + 'px',
    });
  }
};
const card = (
  <Box m="0">
    <Title as="h3" size="5">
      Open every day
    </Title>
    <Paragraph>From nine to six, and until eight on Thursdays.</Paragraph>
  </Box>
);
const PLANS = [
  ['Basic', 'One project and up to three people.'],
  ['Team', 'Any number of projects, and shared reports.'],
  ['Company', 'Single sign-on and phone support.'],
];
export default kit({
  name: 'Reveal',
  group: 'Components',
  sets: [
    {
      name: 'Components/Reveal',
      of: Reveal,
      width: 320,
      gap: 80,
      pad: 80,
      description:
        'Animates its content in when it scrolls into view. Design with revealed true. False shows where the movement starts.',
      axes: { animation: kinds, revealed: ['true', 'false'] },
      cols: 'revealed',
      render: v => <Reveal animation={v.animation as 'fade'}>{card}</Reveal>,
      act: (h, v: V) =>
        hold(
          h.querySelector<HTMLElement>('.is-revealed')!,
          v.revealed === 'true',
          v.animation
        ),
      toVariant: p => ({
        animation: p.animation ?? 'fade-up',
        revealed: 'true',
      }),
      slots: { children: el => el.querySelector(':scope > [data-slot]') ?? el },
    },
  ],
  examples: [
    {
      title: 'A section on a landing page',
      note: 'Seen, and at rest. This is what people read, so it is what you design.',
      width: 900,
      render: () => (
        <Reveal>
          <Box m="0" p="6" textAlign="centered">
            <Title as="h3" size="4">
              Your first report in ten minutes
            </Title>
            <Paragraph mb="5">
              Connect a spreadsheet, pick the columns, and share the link.
            </Paragraph>
            <Button color="primary">Start a trial</Button>
          </Box>
        </Reveal>
      ),
    },
    {
      title: 'One after the other',
      note: 'With `cascade`, each child starts 80 ms after the one before it. The first card is in place, the second is on its way, and the third has not started.',
      width: 900,
      act: h =>
        h.querySelectorAll<HTMLElement>('.column').forEach((e, i) => {
          const card = e.firstElementChild as HTMLElement;
          if (!i) return;
          card.style.opacity = i === 1 ? '.6' : '.2';
          card.style.marginTop = (i === 1 ? 10 : 24) + 'px';
        }),
      render: () => (
        <Columns>
          {PLANS.map(([t, p]) => (
            <Column key={t}>
              <Card>
                <Title as="h3" size="5">
                  {t}
                </Title>
                <Paragraph>{p}</Paragraph>
              </Card>
            </Column>
          ))}
        </Columns>
      ),
    },
  ],
  docs: {
    summary:
      'Fades and moves its content into place the first time it scrolls into view.',
    anatomy: [
      ['content', 'The `children` slot. Reveal draws nothing of its own.'],
    ],
    usage: [
      'Design the page with everything revealed. Use `revealed` false only to show where a movement starts.',
      'fade only fades. fade-up and fade-down also move the content 24 px, slide-left and slide-right 64 px. The name is the way it travels.',
      'zoom grows the content from 92 percent of its size. Here it is only drawn narrower. flip tilts it up from 15 degrees. Here it looks like fade.',
      'It takes 600 ms, and starts when 15 percent of the content is in view. `duration`, `delay` and `threshold` change that.',
      '`cascade` moves the children one after the other, 80 ms apart. Use it for a row of cards or a short list.',
      'It happens once. With `once` off, it happens each time the content comes back into view.',
    ],
    dos: [
      'Use one animation for the whole page.',
      'Keep it for a few sections on a landing page or a story.',
    ],
    donts: [
      "Don't put it on what people see first. They would wait for it.",
      "Don't use it in an app where people work all day.",
    ],
    states: [
      '`revealed` false is before the content comes into view. In the browser it cannot be seen at all. Here it keeps some opacity, so you can find it.',
      '`revealed` true is the rest of the time.',
    ],
    a11y: [
      'Screen readers can read the content the whole time, seen or not.',
      'For people who ask for less motion there is no animation. The content is simply there.',
      'It also shows at once when the code of the page does not load.',
      'A link inside it that takes focus brings it into view.',
    ],
    props: [
      'children',
      'animation',
      'duration',
      'delay',
      'threshold',
      'once',
      'cascade',
      'cascadeInterval',
    ],
  },
});
