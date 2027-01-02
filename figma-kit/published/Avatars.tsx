import { Avatars, Avatar } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
const A = Avatar as any;
const sizes = [
  '48x48',
  '16x16',
  '24x24',
  '32x32',
  '64x64',
  '96x96',
  '128x128',
] as const;
/** The line around each avatar is drawn by the group, so every avatar gets a box here that carries it. All sit in one layer inside the group, which is the slot. */
const group = (el: Element) => {
  const box = el.matches('.avatars') ? el : el.querySelector('.avatars');
  if (!box) return null;
  const list = document.createElement('span'),
    gap = getComputedStyle(box);
  list.dataset.kitName = 'list';
  Object.assign(list.style, {
    display: 'inline-flex',
    alignItems: 'center',
    columnGap: gap.columnGap,
    rowGap: gap.rowGap,
  });
  const all = [...box.children].filter(c =>
      c.matches('.avatar')
    ) as HTMLElement[],
    look = all.map(a => {
      const s = getComputedStyle(a);
      return { r: s.borderRadius, m: s.marginInlineStart };
    }),
    spaced = box.classList.contains('is-spaced');
  all.forEach((a, i) => {
    if (spaced) {
      list.append(a);
      return;
    }
    const ring = document.createElement('span');
    ring.dataset.kitName = 'ring';
    Object.assign(ring.style, {
      position: 'relative',
      display: 'inline-flex',
      flexShrink: '0',
      borderRadius: look[i].r,
      boxShadow:
        '0 0 0 var(--bulma-avatars-ring-width) var(--bulma-avatars-ring-color)',
      marginInlineStart: look[i].m,
    });
    ring.append(a);
    list.append(ring);
    a.style.boxShadow = 'none';
    a.style.marginInlineStart = '0';
  });
  box.append(list);
  return list;
};
const people = [
  <A key="1" initials="AR" alt="Ana Ruiz" color="primary" />,
  <A key="2" initials="BC" alt="Ben Cole" color="warning" />,
  <A key="3" initials="CW" alt="Chi Wen" color="success" />,
  <A key="4" initials="DN" alt="Dana North" />,
  <A key="5" initials="EO" alt="Eli Ost" />,
  <A key="6" initials="FP" alt="Fay Park" />,
];
export default kit({
  name: 'Avatars',
  group: 'Components',
  sets: [
    {
      name: 'Components/Avatars',
      of: Avatars,
      description: 'A row of avatars, overlapping or side by side.',
      axes: {
        size: sizes,
        spaced: ['false', 'true'],
        spacing: ['md', 'sm', 'lg'],
      },
      gap: 24,
      render: v => (
        <Avatars
          size={v.size as '48x48'}
          spacing={v.spacing as 'md'}
          spaced={v.spaced === 'true'}
          max={3}
        >
          {people}
        </Avatars>
      ),
      slots: { children: group },
    },
  ],
  examples: [
    {
      title: 'Members of a project',
      render: () => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Avatars size="32x32" max={4}>
            {people}
          </Avatars>
          <span>6 people can edit</span>
        </div>
      ),
    },
    {
      title: 'Side by side',
      note: 'With `spaced`, the avatars do not overlap.',
      render: () => (
        <Avatars spaced spacing="sm">
          {people.slice(0, 4)}
        </Avatars>
      ),
    },
  ],
  docs: {
    summary: 'A group of avatars, such as the members of a project.',
    anatomy: [
      ['children', 'The avatars. They share one size and one shape.'],
      [
        'ring',
        'Two pixels in the page color, so overlapping avatars stay apart.',
      ],
      ['surplus', 'The last avatar, +3, counts the people who are not shown.'],
    ],
    usage: [
      'Edit the `children` slot and add, remove or duplicate an avatar. Keep the size of every avatar the same as the size of the group.',
      'In code `max` sets how many show, and the rest become the +N avatar. It only appears when it stands for two or more.',
      '`spacing` is how far they overlap: sm 8 pixels, md 12 and lg 16. With `spaced` it is the gap between them.',
      'At the two smallest sizes, use sm or `spaced` so the initials stay readable.',
    ],
    dos: [
      'Show three to five people, then the count.',
      'Put the people who matter most first.',
    ],
    donts: [
      "Don't mix shapes or sizes in one group.",
      "Don't use it as the only list of names. Link to one.",
    ],
    a11y: [
      'Every avatar has the name of its person, and the +N avatar says how many more there are.',
      'Give the group a role and a name, such as Project members.',
      'A focused avatar comes to the front so its focus ring is never covered.',
    ],
    props: ['size', 'spacing', 'spaced', 'max', 'shape', 'surplusLabel'],
  },
});
