import { Tabs } from '@allxsmith/bestax-bulma';
import { kit, val, type V } from 'kit';
const look = (v: V) => ({
  boxed: v.style === 'boxed',
  toggle: v.style === 'toggle' || v.style === 'rounded',
  rounded: v.style === 'rounded',
});
const size = (v: V) => (v.size === 'normal' ? undefined : val(v.size));
const styleOf = (el: Element) => {
  const c = el.closest('.tabs')?.classList;
  return c?.contains('is-toggle-rounded')
    ? 'rounded'
    : c?.contains('is-toggle')
      ? 'toggle'
      : c?.contains('is-boxed')
        ? 'boxed'
        : 'default';
};
const sizeOf = (el: Element) =>
  ['small', 'medium', 'large'].find(s =>
    el.closest('.tabs')?.classList.contains('is-' + s)
  ) ?? 'normal';
const three = (
  <Tabs.List>
    <Tabs.Tab index={0}>Pictures</Tabs.Tab>
    <Tabs.Tab index={1}>Music</Tabs.Tab>
    <Tabs.Tab index={2}>Videos</Tabs.Tab>
  </Tabs.List>
);
const styles = ['default', 'boxed', 'toggle', 'rounded'];
const sizes = ['normal', 'small', 'medium', 'large'];
export default kit({
  name: 'Tabs',
  group: 'Components',
  sets: [
    {
      name: 'Components/Tabs/Tab',
      of: Tabs.Tab,
      when: (_, el) =>
        !el.closest('.is-vertical') &&
        styleOf(el) !== 'rounded' &&
        styleOf(el) !== 'toggle',
      description: 'One tab. Add copies of it to the children slot of Tabs.',
      axes: {
        style: ['default', 'boxed'],
        size: sizes,
        state: ['default', 'hovered', 'focused', 'active', 'disabled'],
      },
      render: v => (
        <Tabs size={size(v)} {...look(v)} value={v.state === 'active' ? 0 : 1}>
          <Tabs.List>
            <Tabs.Tab index={0} icon="image" disabled={v.state === 'disabled'}>
              Pictures
            </Tabs.Tab>
          </Tabs.List>
        </Tabs>
      ),
      root: h => h.querySelector('li'),
      force: v =>
        v.state === 'hovered'
          ? { a: ['hover'] }
          : v.state === 'focused'
            ? { a: ['focus', 'focus-visible'] }
            : undefined,
      text: {
        children: el =>
          el.querySelector('a > span:not(.icon)') ?? el.querySelector('a'),
      },
      show: { hasIcon: { sel: '.icon', def: false } },
      swap: { icon: '.icon' },
      toVariant: (p, el) => ({
        style: styleOf(el),
        size: sizeOf(el),
        state: el.classList.contains('is-active')
          ? 'active'
          : p.disabled
            ? 'disabled'
            : 'default',
      }),
    },
    {
      name: 'Components/Tabs',
      code: (_v, p) => ({
        children: <Tabs.List>{p.parts('children')}</Tabs.List>,
      }),
      of: Tabs,
      when: p => !p.vertical,
      width: 480,
      axes: {
        style: styles,
        size: sizes,
        align: ['left', 'centered', 'right', 'fullwidth'],
      },
      render: v => (
        <Tabs
          size={size(v)}
          align={
            v.align === 'centered' || v.align === 'right' ? v.align : undefined
          }
          isFullwidth={v.align === 'fullwidth'}
          {...look(v)}
        >
          {three}
        </Tabs>
      ),
      slots: { children: 'ul' },
      toVariant: p => ({
        style:
          p.rounded && p.toggle
            ? 'rounded'
            : p.toggle
              ? 'toggle'
              : p.boxed
                ? 'boxed'
                : 'default',
        align: p.isFullwidth || p.expanded ? 'fullwidth' : (p.align ?? 'left'),
      }),
    },
    {
      name: 'Components/Tabs/VerticalTab',
      of: Tabs.Tab,
      width: 480,
      when: (_, el) =>
        !!el.closest('.is-vertical') &&
        styleOf(el) === 'default' &&
        sizeOf(el) === 'normal',
      description:
        'One tab of a vertical list. Add copies of it to the children slot of Tabs / Vertical.',
      axes: {
        side: ['left', 'right'],
        state: ['default', 'hovered', 'focused', 'active', 'disabled'],
      },
      render: v => (
        <Tabs
          vertical
          side={v.side as 'left'}
          value={v.state === 'active' ? 0 : 1}
        >
          <Tabs.List>
            <Tabs.Tab index={0} icon="image" disabled={v.state === 'disabled'}>
              Pictures
            </Tabs.Tab>
          </Tabs.List>
          <Tabs.Content>
            <Tabs.Content.Item index={0}>{null}</Tabs.Content.Item>
          </Tabs.Content>
        </Tabs>
      ),
      root: h => h.querySelector('li'),
      force: v =>
        v.state === 'hovered'
          ? { a: ['hover'] }
          : v.state === 'focused'
            ? { a: ['focus', 'focus-visible'] }
            : undefined,
      text: {
        children: el =>
          el.querySelector('a > span:not(.icon)') ?? el.querySelector('a'),
      },
      show: { hasIcon: { sel: '.icon', def: false } },
      swap: { icon: '.icon' },
      toVariant: (p, el) => ({
        side: el.closest('.tabs-root')?.classList.contains('is-right')
          ? 'right'
          : 'left',
        state: el.classList.contains('is-active')
          ? 'active'
          : p.disabled
            ? 'disabled'
            : 'default',
      }),
    },
    {
      name: 'Components/Tabs/Vertical',
      code: (_v, p) => ({
        children: <Tabs.List>{p.parts('children')}</Tabs.List>,
      }),
      of: Tabs,
      when: p => p.vertical,
      axes: { style: styles, side: ['left', 'right'] },
      width: 480,
      root: h => h.querySelector('.tabs'),
      render: v => (
        <Tabs vertical side={v.side as 'left'} {...look(v)}>
          {three}
          <Tabs.Content>
            <Tabs.Content.Item index={0}>{null}</Tabs.Content.Item>
          </Tabs.Content>
        </Tabs>
      ),
      slots: { children: 'ul' },
      description:
        'Tabs in a column, `vertical`, beside the panel they switch.',
      toVariant: p => ({
        style:
          p.rounded && p.toggle
            ? 'rounded'
            : p.toggle
              ? 'toggle'
              : p.boxed
                ? 'boxed'
                : 'default',
        side: p.side ?? 'left',
      }),
    },
  ],
  examples: [
    {
      title: 'Views of a project',
      render: () => (
        <div>
          <Tabs>
            <Tabs.List>
              <Tabs.Tab index={0} icon="list">
                Tasks
              </Tabs.Tab>
              <Tabs.Tab index={1} icon="calendar">
                Schedule
              </Tabs.Tab>
              <Tabs.Tab index={2} icon="file">
                Files
              </Tabs.Tab>
            </Tabs.List>
          </Tabs>
          <p>Four tasks are due this week.</p>
        </div>
      ),
    },
    {
      title: 'A small switch',
      render: () => (
        <div style={{ width: 168 }}>
          <Tabs toggle size="small">
            <Tabs.List>
              <Tabs.Tab index={0}>Day</Tabs.Tab>
              <Tabs.Tab index={1}>Week</Tabs.Tab>
              <Tabs.Tab index={2}>Month</Tabs.Tab>
            </Tabs.List>
          </Tabs>
        </div>
      ),
    },
  ],
  docs: {
    summary: 'Switches between views of the same thing, one at a time.',
    anatomy: [
      ['tab list', 'The `children` slot. It holds the tabs.'],
      [
        'tab',
        'Components/Tabs/Tab, with a label and an optional icon. In a vertical list it is Components/Tabs/VerticalTab.',
      ],
      [
        'panel',
        'The content the picked tab shows. It goes below, or beside a vertical list, and is not part of the component.',
      ],
    ],
    usage: [
      '`style` stands for the `boxed`, `toggle` and `rounded` props. rounded needs `toggle` in code.',
      'fullwidth under `align` is the `isFullwidth` prop.',
      'Add, remove or reorder tabs in the slot.',
    ],
    dos: [
      'Keep labels to one or two words.',
      'Put the view people need most first.',
    ],
    donts: [
      "Don't use tabs for steps that go in order. Use Steps.",
      "Don't use them to move between pages. Use Navbar, Menu or Sidebar.",
    ],
    states: [
      'active is the picked tab.',
      'hovered and focused are what the browser shows. disabled is the `disabled` prop of Tabs.Tab.',
    ],
    a11y: [
      'The list is one stop for the Tab key. The arrow keys move between tabs, and Enter or Space picks one.',
      'Disabled tabs are skipped.',
      'Each tab names the panel it opens.',
    ],
  },
});
