import { Tooltip, Button, IconButton, Tag } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS } from 'kit';
import { shown, wrap } from './_wrap';
/** The trigger has no element of its own in React, so it gets one here. */
const trigger = (el: Element) => wrap(el, 'trigger', '.tooltip-content');
const plain = (p: any) => !p.color && !p.size && !p.square && !p.content;
// a tooltip moves to stay on the screen, so each one gets room around it
const room = { padding: '90px 280px', display: 'inline-block' };
// so the bubble in Figma is as wide as its label, up to the 240 pixels where a long one wraps
const grows = (t: Element) => {
  const c = t.querySelector<HTMLElement>('.tooltip-content')!;
  if (!t.matches('.is-multiline')) {
    c.style.cssText += ';width:auto;white-space:nowrap';
    c.dataset.kitKeep = 'most-width';
  }
  return t;
};
const positions = ['top', 'bottom', 'left', 'right'] as const;
export default kit({
  name: 'Tooltip',
  group: 'Components',
  sets: [
    {
      name: 'Components/Tooltip/Bubble',
      code: () => ({ active: undefined, children: () => {} }),
      of: Tooltip,
      at: '.tooltip-content',
      when: (p, el) => !plain(p) && shown(el),
      root: h => {
        const c = h.querySelector<HTMLElement>('.tooltip-content')!;
        c.dataset.kitKeep = 'most-width';
        return c;
      },
      gap: 32,
      description:
        'The tooltip alone, with its arrow. Place it 9 pixels from what it explains, at the side it is named for.',
      cols: 'position',
      axes: {
        color: ['default', ...COLORS, 'dark', 'light'],
        size: ['normal', 'small', 'medium', 'large'],
        square: ['false', 'true'],
        position: positions,
      },
      render: v => (
        <div style={room}>
          <Tooltip
            active
            animated={false}
            label="Save a copy"
            color={val(v.color) as 'link'}
            size={v.size === 'normal' ? undefined : (v.size as 'small')}
            square={v.square === 'true'}
            position={v.position as 'top'}
          >
            <span style={{ width: 20, height: 20 }} />
          </Tooltip>
        </div>
      ),
      text: { label: ':root' },
      toVariant: p => ({ position: p.position ?? 'top' }),
    },
    {
      name: 'Components/Tooltip',
      code: (_v, p) => ({ active: undefined, children: p.slot('trigger') }),
      of: Tooltip,
      when: (p, el) =>
        plain(p) && shown(el.querySelector(':scope > .tooltip-content')),
      root: h => grows(h.querySelector('.tooltip')!),
      gap: 130,
      pad: 260,
      description:
        'What is explained, and the tooltip over it. Put any component in the trigger slot.',
      cols: 'position',
      axes: {
        dashed: ['false', 'true'],
        multiline: ['false', 'true'],
        position: positions,
      },
      render: v => (
        <div style={room}>
          <Tooltip
            active
            animated={false}
            label="Save a copy"
            position={v.position as 'top'}
            multiline={v.multiline === 'true'}
            dashed={v.dashed === 'true'}
          >
            {v.dashed === 'true' ? <span>SKU</span> : <Button>Copy</Button>}
          </Tooltip>
        </div>
      ),
      slots: { trigger },
      text: { label: '.tooltip-content' },
      toVariant: p => ({ position: p.position ?? 'top' }),
    },
  ],
  examples: [
    {
      title: 'Names an icon button',
      render: () => (
        <div style={{ padding: '44px 24px 4px', display: 'flex', gap: 8 }}>
          <IconButton icon="bold" aria-label="Bold" />
          <Tooltip active animated={false} label="Italic">
            <IconButton icon="italic" aria-label="Italic" />
          </Tooltip>
          <IconButton icon="underline" aria-label="Underline" />
        </div>
      ),
    },
    {
      title: 'Explains a term',
      note: 'With `dashed`, a dashed line says there is more to read.',
      render: () => (
        <div style={{ padding: '4px 0 56px 60px' }}>
          Your plan has{' '}
          <Tooltip
            active
            animated={false}
            dashed
            position="bottom"
            label="People who can edit files"
          >
            <span>3 seats</span>
          </Tooltip>{' '}
          left.
        </div>
      ),
    },
    {
      title: 'In a color',
      render: () => (
        <div style={{ width: 309, padding: '8px 0' }}>
          <Tooltip
            active
            animated={false}
            color="danger"
            position="right"
            label="Two fields need your attention"
          >
            <Tag color="danger" isLight>
              Incomplete
            </Tag>
          </Tooltip>
        </div>
      ),
    },
  ],
  docs: {
    summary:
      'A short hint that shows when people point at something or reach it with the keyboard.',
    anatomy: [
      ['trigger', 'What the tooltip explains. It can be any component.'],
      ['bubble', 'The box with the text, `label`.'],
      ['arrow', 'A small triangle that points at the trigger.'],
    ],
    usage: [
      'Use Tooltip for the usual dark one. For a color, a size or square corners, place a Tooltip / Bubble beside its trigger.',
      '`position` is the side it opens on. In code, auto picks a side with room.',
      'A long label wraps at 240 pixels. `multiline` is always that wide, with the text in the center.',
      'The tooltip stands 9 pixels from a trigger 40 pixels high, such as a button. Above or below a lower one, place a Tooltip / Bubble yourself.',
      'To show a closed tooltip, use its trigger alone.',
    ],
    dos: [
      'Keep it to a few words.',
      'Use it to name buttons that are only an icon.',
    ],
    donts: [
      "Don't hide something people need in a tooltip. Touch screens do not show it by default.",
      "Don't put links or buttons in it. Use Popover or HoverCard.",
    ],
    states: ['`active` keeps it shown. It has no other states.'],
    a11y: [
      'It shows on keyboard focus as well as on hover, and the pointer can move onto it.',
      'Escape hides it.',
      'A screen reader reads it as the description of its trigger.',
    ],
    props: [
      'label',
      'content',
      'position',
      'color',
      'size',
      'square',
      'multiline',
      'dashed',
      'active',
      'openOnTap',
      'delay',
      'closeDelay',
    ],
  },
});
