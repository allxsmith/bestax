import { IconText, Notification } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS } from 'kit';
const color = (p: any) => {
  const c = p.textColor ?? p.color;
  return COLORS.includes(c) ? c : 'default';
};
const nth = (sel: string, i: number) => (el: Element) =>
  el.querySelectorAll(sel)[i] ?? null;
const words = ':scope > span:not(.icon)';
export default kit({
  name: 'IconText',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/IconText',
      code: (v, p) => ({
        iconProps: {
          name: p.icon('icon'),
          size: v.iconSize === 'normal' ? undefined : val(v.iconSize),
        },
      }),
      of: IconText,
      when: p => !p.items && !!p.iconProps && !!p.children,
      description: 'An icon with text beside it, aligned on one line.',
      axes: {
        color: ['default', ...COLORS],
        iconSize: ['normal', 'small', 'medium', 'large'],
      },
      render: v => (
        <IconText
          textColor={val(v.color)}
          iconProps={{
            name: 'star',
            size: v.iconSize === 'normal' ? undefined : val(v.iconSize),
          }}
        >
          Top rated
        </IconText>
      ),
      text: { children: words },
      swap: { icon: '.icon' },
      toVariant: p => ({
        color: color(p),
        iconSize: p.iconProps?.size ?? 'normal',
      }),
    },
    {
      name: 'Elements/IconText/Items',
      code: (v, p) => (
        <IconText
          color={val(v.color) as 'info'}
          items={
            [1, 2, 3].map(n =>
              n === 1 || p.on(`item ${n} text`)
                ? {
                    iconProps:
                      n === 1 || p.on(`item ${n} icon`)
                        ? { name: p.icon(`icon ${n}`) }
                        : undefined,
                    text: p.text(`text ${n}`),
                  }
                : undefined
            ) as any
          }
        />
      ),
      description:
        'Several icon and text pairs on one line, the `items` prop. Each pair has its own text and icon.',
      axes: { color: ['default', ...COLORS] },
      render: v => (
        <IconText
          textColor={val(v.color)}
          items={[
            { iconProps: { name: 'train' }, text: 'Denver' },
            { iconProps: { name: 'arrow-right' }, text: 'Chicago' },
            { iconProps: { name: 'flag-checkered' }, text: 'New York' },
          ]}
        />
      ),
      text: {
        'text 1': nth(words, 0),
        'text 2': nth(words, 1),
        'text 3': nth(words, 2),
      },
      swap: {
        'icon 1': nth('.icon', 0),
        'icon 2': nth('.icon', 1),
        'icon 3': nth('.icon', 2),
      },
      show: {
        'item 2 icon': nth('.icon', 1),
        'item 2 text': nth(words, 1),
        'item 3 icon': nth('.icon', 2),
        'item 3 text': nth(words, 2),
      },
    },
  ],
  examples: [
    {
      title: 'Contact details',
      render: () => (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: 8,
          }}
        >
          <IconText iconProps={{ name: 'envelope' }}>
            hello@example.com
          </IconText>
          <IconText iconProps={{ name: 'phone' }}>555 0134</IconText>
          <IconText iconProps={{ name: 'location-dot' }}>
            12 Harbor Street
          </IconText>
        </div>
      ),
    },
    {
      title: 'Status',
      note: 'The word carries the status and the color repeats it.',
      render: () => (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: 8,
          }}
        >
          <IconText textColor="success" iconProps={{ name: 'circle-check' }}>
            Payment received
          </IconText>
          <IconText
            textColor="danger"
            iconProps={{ name: 'triangle-exclamation' }}
          >
            Card declined
          </IconText>
        </div>
      ),
    },
    {
      title: 'In a notification',
      render: () => (
        <Notification color="info" isSoft>
          <IconText iconProps={{ name: 'circle-info' }}>
            Your trial ends on Friday.
          </IconText>
        </Notification>
      ),
    },
  ],
  docs: {
    summary:
      'An icon and its text, kept on one line with the right space between them.',
    anatomy: [
      [
        'icon',
        'Swap it with the `icon` property. `iconSize` stands for the `size` in `iconProps`.',
      ],
      ['text', 'The `children` property.'],
    ],
    usage: [
      'Use it in text, lists, headings and notifications. Inside a Button, turn on the icon of the Button instead.',
      'For a route, a breadcrumb or a rating, use the Items set and hide the pairs you do not need.',
    ],
    dos: [
      'Pick an icon that repeats what the text says.',
      'Keep the icon and the text in one color.',
    ],
    donts: ["Don't let the icon say something the text leaves out."],
    a11y: [
      'An icon that repeats the text beside it has no name, so a screen reader reads only the text.',
      'Give an icon a name with `ariaLabel` when it says something the text does not.',
    ],
    props: ['color', 'textColor', 'iconProps', 'items', 'children'],
  },
});
