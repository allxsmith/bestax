import { Autocomplete } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS } from 'kit';
import { words } from './_field';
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
const field = (h: Element) => h.querySelector<HTMLInputElement>('input.input')!;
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
const CITIES = ['Lisbon', 'Liverpool', 'Ljubljana', 'London'];
const has = (p: any) => p.value || p.defaultValue || p.bind?.value;
export default kit({
  name: 'Autocomplete',
  group: 'Form',
  sets: [
    {
      name: 'Form/Autocomplete/Item',
      code: 'Autocomplete draws a row for each item of `data`.',
      of: Autocomplete,
      at: '.dropdown-item',
      when: (_, el) => !el.classList.contains('has-text-grey'),
      description:
        'One suggestion. The pointer and the arrow keys both highlight.',
      axes: { size: sizes, state: ['default', 'highlighted', 'disabled'] },
      width: 280,
      solo: true,
      render: v => (
        <Autocomplete
          aria-label="City"
          size={size(v.size)}
          openOnFocus
          data={[
            { value: '1', label: 'Lisbon', disabled: v.state === 'disabled' },
          ]}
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
        state: el.classList.contains('is-disabled')
          ? 'disabled'
          : el.classList.contains('is-active')
            ? 'highlighted'
            : 'default',
      }),
      text: { children: ':root' },
    },
    {
      name: 'Form/Autocomplete',
      code: (v, p) => ({
        data: () => {},
        ...(v.state === 'filled'
          ? { placeholder: undefined, defaultValue: p.text('value') }
          : { placeholder: p.text('placeholder') }),
      }),
      of: Autocomplete,
      at: '.control',
      description:
        'The field. Its open list is Form/Autocomplete/Menu. `clearable` shows its button only while `state` is filled.',
      axes: {
        color: ['default', ...COLORS],
        size: sizes,
        state: [
          'default',
          'hovered',
          'focused',
          'disabled',
          'loading',
          'filled',
        ],
      },
      width: 280,
      render: v => (
        <Autocomplete
          aria-label="City"
          placeholder="Search cities"
          color={val(v.color)}
          size={size(v.size)}
          disabled={v.state === 'disabled'}
          loading={v.state === 'loading'}
          clearable
          defaultValue={v.state === 'filled' ? 'Lisbon' : undefined}
        />
      ),
      root: h => h.querySelector('.control'),
      force: v =>
        v.state === 'hovered'
          ? { 'input.input': ['hover'] }
          : v.state === 'focused'
            ? { 'input.input': ['focus', 'focus-visible'] }
            : undefined,
      toVariant: (p, el) => ({
        state: p.disabled
          ? 'disabled'
          : p.loading
            ? 'loading'
            : has(p) || el.querySelector('input')?.value
              ? 'filled'
              : 'default',
      }),
      text: words(),
      show: { clearable: { sel: '.is-clickable', def: false } },
    },
    {
      name: 'Form/Autocomplete/Menu',
      code: (v, p) => ({
        data: () => {},
        defaultValue: v.empty === 'true' ? () => {} : undefined,
        header: p.on('hasHeader') ? p.text('header') : undefined,
        footer: p.on('hasFooter') ? p.text('footer') : undefined,
        ...p.none('children'),
      }),
      of: Autocomplete,
      at: '.dropdown-content',
      description:
        'The list under the field. Put Form/Autocomplete/Item in the `children` slot.',
      axes: { empty: [false, true], size: sizes },
      width: 280,
      solo: true,
      render: v => (
        <Autocomplete
          aria-label="City"
          size={size(v.size)}
          data={v.size === 'large' ? CITIES.slice(1) : CITIES}
          header="Cities"
          footer="4 of 218 cities"
          empty="No cities match"
        />
      ),
      root: h => h.querySelector('.dropdown-content'),
      act: async (h, v) => {
        await type(h, v.empty === 'true' ? 'Lz' : 'L');
        only(h, h.querySelector('.dropdown-content'));
      },
      toVariant: (p, el) => ({
        size: p.size ?? 'normal',
        empty: String(!el.querySelector('[role=listbox]')),
      }),
      text: { header: '.dropdown-header', footer: '.dropdown-footer' },
      show: {
        hasHeader: { sel: '.dropdown-header', def: false },
        hasFooter: { sel: '.dropdown-footer', def: false },
      },
      slots: { children: el => el.querySelector('[role=listbox]') ?? null },
    },
  ],
  examples: [
    {
      title: 'Suggestions while typing',
      note: 'The list opens 4 px under the field and is as wide as the field.',
      render: () => (
        <div style={{ height: 250 }}>
          <Autocomplete label="City" clearable data={CITIES} />
        </div>
      ),
      act: async h => {
        await type(h, 'L');
        await key(h, 'ArrowDown');
      },
    },
    {
      title: 'A heading and a count',
      render: () => (
        <div style={{ height: 290 }}>
          <Autocomplete
            label="Airport"
            data={['Porto (OPO)', 'Porto Alegre (POA)', 'Porto Seguro (BPS)']}
            header="Airports"
            footer="3 of 1,240 airports"
          />
        </div>
      ),
      act: h => type(h, 'Porto'),
    },
    {
      title: 'Nothing matches',
      note: 'Say so, instead of closing the list.',
      render: () => (
        <div style={{ height: 130 }}>
          <Autocomplete label="City" data={CITIES} empty="No cities match" />
        </div>
      ),
      act: h => type(h, 'Zand'),
    },
    {
      title: 'With an error',
      render: () => (
        <Autocomplete
          label="Employer"
          color="danger"
          messageColor="danger"
          defaultValue="Nor"
          message="Write the full name of your employer."
        />
      ),
    },
  ],
  docs: {
    summary:
      'A text field that suggests words while people type. They can take one, or keep what they typed.',
    anatomy: [
      ['field', 'The input, with a clear button or a spinner on the right.'],
      [
        'menu',
        'The list under the field. It scrolls when it is taller than 200 px.',
      ],
      ['item', 'One suggestion.'],
      ['header and footer', 'Optional lines over and under the suggestions.'],
      ['empty message', 'What the list says when nothing matches.'],
    ],
    usage: [
      'Put Form/Autocomplete/Menu 4 px under the field for the open list.',
      'In the filled state the text is the `value` property. In every other state it is `placeholder`.',
      '`clearable` adds a button that empties the field. It shows only with `state` at filled, since an empty field has nothing to clear.',
      'Add and remove suggestions in the `children` slot of the menu.',
      'Put a label above and help text below, as in the examples. In code the `label` and `message` props draw both.',
      'The empty message is one line of text. Type over it in the `empty` variant.',
    ],
    dos: [
      "Use it when people may write something that isn't in the list, such as a street or an employer.",
      'Keep the suggestions short, so one line holds each.',
    ],
    donts: [
      "Don't use it when only the listed choices are allowed. Use Combobox.",
      "Don't use it to collect several words. Use Taginput.",
    ],
    states: [
      "hovered and focused are the browser's own states, with no prop of their own.",
      'highlighted is the suggestion under the pointer or the one the arrow keys are on.',
      'The clear button shows only while the field holds text, so it is in the filled state.',
    ],
    a11y: [
      'The label names the field and the list.',
      'Focus stays in the field. The arrow keys move the highlight, and Enter takes it.',
      'The heading, the count and the empty message sit beside the list, not in it.',
      'With a message, the danger color also marks the field as invalid for screen readers.',
    ],
  },
});
