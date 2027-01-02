import { Taginput } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS } from 'kit';
const size = (v?: string) =>
  v === 'normal' || v === undefined ? undefined : (v as 'small');
const sizes = ['normal', 'small', 'medium', 'large'];
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const only = (host: HTMLElement, el: Element | null) => {
  host.style.visibility = 'hidden';
  (el as HTMLElement | null)?.style.setProperty('visibility', 'visible');
};
// The list closes when the field loses focus, and the kit drops focus before it draws. So the field doesn't hear of it here.
const hold = () =>
  ['blur', 'focusout'].forEach(t =>
    window.addEventListener(t, e => e.stopImmediatePropagation(), true)
  );
const field = (h: Element) =>
  h.querySelector<HTMLInputElement>('.taginput input.input')!;
const key = async (h: Element, k: string) => {
  field(h).dispatchEvent(
    new KeyboardEvent('keydown', { key: k, bubbles: true })
  );
  await wait(40);
};
const type = async (h: Element, text?: string) => {
  hold();
  const i = field(h);
  i.focus();
  if (text) {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value'
    )!.set!.call(i, text);
    i.dispatchEvent(new Event('input', { bubbles: true }));
  }
  await wait(60);
};
const TOPICS = ['Budget', 'Hiring', 'Travel'];
const DATA = ['Security', 'Sales', 'Shipping', 'Support'];
const filled = (el: Element) => !!el.querySelector('.tag');
// The tags wrap when the field is full. The empty input after them is left out, so a tag dropped into the slot lands behind the last one.
const wraps = (h: Element) => {
  const t = h.querySelector<HTMLElement>('.taginput-container .tags');
  if (t && filled(t)) {
    t.setAttribute('data-kit-wrap', '');
    field(h).style.display = 'none';
  }
};
const force = (s: string) =>
  s === 'hovered'
    ? { '.taginput-container': ['hover'] }
    : s === 'focused'
      ? {
          '.taginput-container': ['focus-within'],
          'input.input': ['focus', 'focus-visible'],
        }
      : undefined;
export default kit({
  name: 'Taginput',
  group: 'Form',
  sets: [
    {
      name: 'Form/Taginput/Tag',
      code: 'Taginput draws it from its `value`.',
      of: Taginput,
      at: '.taginput-container .tag',
      description: 'One word in the field, with a button that takes it out.',
      axes: {
        rounded: [false, true],
        tagColor: ['default', ...COLORS, 'dark', 'light'],
        size: sizes,
      },
      render: v => (
        <Taginput
          aria-label="Topic"
          tagColor={val(v.tagColor)}
          size={size(v.size)}
          rounded={v.rounded === 'true'}
          defaultValue={['Budget']}
        />
      ),
      root: h => h.querySelector('.tag'),
      act: h => only(h, h.querySelector('.tag')),
      toVariant: p => ({
        tagColor: p.tagColor ?? 'default',
        size: p.size ?? 'normal',
        rounded: String(!!p.rounded),
      }),
      text: { children: ':root' },
      show: { closable: { sel: '.delete', def: true } },
    },
    {
      name: 'Form/Taginput/Item',
      code: 'Taginput draws it from `data`.',
      of: Taginput,
      at: '.dropdown-item',
      description:
        'One suggestion. The pointer and the arrow keys both highlight.',
      axes: { size: sizes, state: ['default', 'highlighted'] },
      width: 280,
      solo: true,
      render: v => (
        <Taginput
          aria-label="Topic"
          size={size(v.size)}
          openOnFocus
          data={['Security']}
        />
      ),
      root: h => h.querySelector('.dropdown-item'),
      act: async (h, v) => {
        await type(h);
        if (v.state === 'highlighted') await key(h, 'ArrowDown');
        only(h, h.querySelector('.dropdown-item'));
      },
      toVariant: (p, el) => ({
        size: p.size ?? 'normal',
        state: el.classList.contains('is-active') ? 'highlighted' : 'default',
      }),
      text: { children: ':root' },
    },
    {
      name: 'Form/Taginput',
      code: (v, p) => ({
        ...(v.state === 'filled'
          ? { value: () => {}, onChange: () => {}, placeholder: undefined }
          : {}),
        defaultValue: undefined,
        ...p.none('value'),
      }),
      of: Taginput,
      at: '.taginput-container',
      description:
        'The field. Its words are in the `value` slot and its open list is Form/Taginput/Menu. `color` shows only while the field has focus: see Form/Taginput/Focused.',
      axes: {
        hasIcon: [false, true],
        state: [
          'default',
          'hovered',
          'focused',
          'disabled',
          'loading',
          'filled',
        ],
        size: sizes,
      },
      width: 600,
      render: v => (
        <Taginput
          aria-label="Topics"
          placeholder="Add a topic"
          icon={v.hasIcon === 'true' ? 'tag' : undefined}
          size={size(v.size)}
          disabled={v.state === 'disabled'}
          loading={v.state === 'loading'}
          defaultValue={
            v.state === 'filled'
              ? TOPICS.slice(0, v.size === 'large' ? 1 : 2)
              : undefined
          }
        />
      ),
      root: h => h.querySelector('.taginput-container'),
      act: wraps,
      force: v => force(v.state),
      toVariant: (p, el) => ({
        hasIcon: String(!!p.icon),
        size: p.size ?? 'normal',
        state: filled(el)
          ? 'filled'
          : p.disabled
            ? 'disabled'
            : p.loading
              ? 'loading'
              : 'default',
      }),
      text: {
        placeholder: el =>
          filled(el) ? null : el.querySelector('input.input'),
      },
      swap: { icon: '.icon.is-left' },
      slots: { value: el => (filled(el) ? el.querySelector('.tags') : null) },
    },
    {
      name: 'Form/Taginput/Focused',
      of: Taginput,
      when: () => false,
      at: '.taginput-container',
      description: 'The field while people type in it, in each `color`.',
      axes: { color: ['default', ...COLORS], size: sizes },
      width: 300,
      render: v => (
        <Taginput
          aria-label="Topics"
          placeholder="Add a topic"
          color={val(v.color)}
          size={size(v.size)}
        />
      ),
      root: h => h.querySelector('.taginput-container'),
      force: () => force('focused'),
      text: { placeholder: 'input.input' },
    },
    {
      name: 'Form/Taginput/Menu',
      code: (_v, p) => ({ data: () => {}, ...p.none('children') }),
      of: Taginput,
      at: '.dropdown-content',
      description:
        'The list under the field. Put Form/Taginput/Item in the `children` slot.',
      axes: { size: sizes },
      width: 280,
      solo: true,
      render: v => (
        <Taginput aria-label="Topic" size={size(v.size)} data={DATA} />
      ),
      root: h => h.querySelector('.dropdown-content'),
      act: async h => {
        await type(h, 'S');
        const list = h.querySelector('.dropdown-content')!,
          w = document.createElement('div');
        w.setAttribute('data-kit-name', 'list');
        w.append(...list.childNodes);
        list.append(w);
        only(h, list);
      },
      toVariant: p => ({ size: p.size ?? 'normal' }),
      slots: { children: el => el.querySelector('[data-kit-name=list]') ?? el },
    },
  ],
  examples: [
    {
      title: 'Words of your own',
      note: 'Enter or a comma adds the word. With `maxTags` a count shows under the field.',
      /* the count is a float and hangs out of the field, so a box of its own holds both */ render:
        () => (
          <div style={{ display: 'flow-root' }}>
            <Taginput label="Topics" maxTags={5} defaultValue={TOPICS} />
          </div>
        ),
    },
    {
      title: 'Suggestions',
      note: 'The list opens 4 px under the field and leaves out what is already picked.',
      render: () => (
        <div style={{ height: 250 }}>
          <Taginput
            label="Departments"
            tagColor="link"
            data={DATA}
            defaultValue={['Finance']}
          />
        </div>
      ),
      act: async h => {
        await type(h, 'S');
        await key(h, 'ArrowDown');
      },
    },
    {
      title: 'Several lines',
      note: 'The field grows with its tags.',
      render: () => (
        <Taginput
          label="Skills"
          icon="tag"
          tagColor="primary"
          rounded
          defaultValue={[
            'Typography',
            'Research',
            'Prototyping',
            'Illustration',
            'Motion',
          ]}
        />
      ),
    },
    {
      title: 'Attached tags',
      render: () => (
        <Taginput
          label="Path"
          attached
          tagColor="info"
          defaultValue={['Europe', 'Norway', 'Bergen']}
        />
      ),
    },
    {
      title: 'With an error',
      render: () => (
        <Taginput
          label="Invite people"
          color="danger"
          messageColor="danger"
          tagColor="danger"
          defaultValue={['ana@example']}
          message="ana@example isn't a full email address."
        />
      ),
    },
  ],
  docs: {
    summary: 'A field that turns each word people type into a tag.',
    anatomy: [
      [
        'field',
        'The bordered box that holds the tags and the typing. It grows when the tags need another line.',
      ],
      ['tag', 'One word, with a button that removes it.'],
      [
        'icon',
        'Optional, on the left. Turn on `hasIcon`, and swap it with `icon`.',
      ],
      ['menu', 'Optional. Suggestions under the field.'],
      [
        'counter',
        'The number of tags out of the most allowed, when there is a limit.',
      ],
    ],
    usage: [
      'Use the filled state to show tags, and edit them in the `value` slot.',
      'Put Form/Taginput/Menu 4 px under the field for the open list.',
      'Tags are Form/Taginput/Tag. `tagColor` sets their color, one for the whole field.',
      'Leave about 250 px for typing after the last tag. In less room the browser puts the typing on a line of its own.',
      'With `attached` the tags touch. Set the gap of the slot to 0, as in the example.',
      'Put a label above and help text below, as in the examples. In code the `label` and `message` props draw both.',
    ],
    dos: [
      'Say how to add a word in the help text or the placeholder.',
      "Suggest the words others used, so people don't write the same thing two ways.",
    ],
    donts: [
      "Don't use it when only a few fixed choices are allowed. Use Checkboxes, or Combobox with `multiple`.",
      "Don't use a tag for a sentence.",
    ],
    states: [
      "hovered and focused are the browser's own states, with no prop of their own.",
      '`color` changes only the focused border and its ring, so the colors are in Form/Taginput/Focused.',
      'Disabled tags lose their remove buttons and fade to 70 percent.',
    ],
    a11y: [
      'The label names the field, and each remove button is named "Remove" and its word.',
      'Backspace in an empty field removes the last tag.',
      'At the limit the field turns read only and keeps focus, and its count is read out.',
      'With suggestions, focus stays in the field and the arrow keys move the highlight.',
    ],
  },
});
