import {
  Field,
  Control,
  Input,
  Select,
  Button,
  Checkbox,
} from '@allxsmith/bestax-bulma';
import { kit, val, COLORS } from 'kit';
/** Puts what a field holds in one box, so the slot is that and not the label or the help text. `same` copies the row's own layout onto it. */
const held = (same?: boolean) => (el: Element) => {
  const old = el.querySelector(':scope > [data-kit-name="children"]');
  if (old) return old;
  const ks = [...el.children].filter(c => !c.matches('.label, .help'));
  if (!ks.length) return null;
  const d = document.createElement('div');
  d.dataset.kitName = 'children';
  if (same) {
    d.className = el.className;
    d.style.cssText = 'flex:1 1 100%;min-width:0;margin:0';
  } else {
    const room = parseFloat(getComputedStyle(ks[ks.length - 1]).marginBottom),
      help = el.querySelector(':scope > .help');
    if (help)
      d.style.paddingBottom =
        Math.max(0, room - parseFloat(getComputedStyle(help).marginTop)) +
        'px'; /* a File keeps more room above the help text than an Input */
  }
  ks[0].before(d);
  d.append(...ks);
  return d;
};
const sz = (x: string) => (x === 'normal' ? undefined : (x as 'small'));
const colorOf = (el?: Element | null) =>
  COLORS.find(c => el?.classList.contains('is-' + c)) ?? 'default';
export default kit({
  name: 'Field',
  group: 'Form',
  sets: [
    {
      name: 'Form/Field',
      code: (v, p) => (
        <Field label={p.on('hasLabel') ? p.text('label') : undefined}>
          {p.slot('children')}
          {p.on('hasMessage') && (
            <p
              className={
                v.messageColor === 'default'
                  ? 'help'
                  : 'help is-' + v.messageColor
              }
            >
              {p.text('message')}
            </p>
          )}
        </Field>
      ),
      of: Field,
      when: p => !p.horizontal && !p.grouped && !p.hasAddons,
      description:
        'A label, a control and its help or error text. Put any control in the slot.',
      axes: { messageColor: ['default', ...COLORS] },
      width: 320,
      // the space below the label belongs to the label here, so hiding it takes the space along
      render: v => (
        <Field
          label="Email"
          labelProps={{ style: { marginBottom: 4, paddingBottom: 4 } }}
        >
          <Input placeholder="you@example.com" color={val(v.messageColor)} />
          <p
            className={
              'help' +
              (v.messageColor === 'default' ? '' : ' is-' + v.messageColor)
            }
          >
            We only use it to sign you in.
          </p>
        </Field>
      ),
      text: { label: ':scope > .label', message: ':scope > .help' },
      show: { hasLabel: ':scope > .label', hasMessage: ':scope > .help' },
      slots: { children: held() },
      toVariant: (p, el) => ({
        messageColor: colorOf(el.querySelector(':scope > .help')),
      }),
    },
    {
      name: 'Form/Field/Horizontal',
      code: (v, p) => (
        <Field
          horizontal
          label={p.on('hasLabel') ? p.text('label') : undefined}
          labelSize={v.labelSize as 'small'}
        >
          {p.slot('children')}
        </Field>
      ),
      of: Field,
      when: (p, el) =>
        p.horizontal &&
        !!el.querySelector(':scope > .field-label') &&
        !!el.querySelector(':scope > .field-body'),
      description: 'The label beside the control, `horizontal`.',
      axes: { labelSize: ['normal', 'small', 'medium', 'large'] },
      width: 624,
      render: v => (
        <Field horizontal>
          <Field.Label
            size={v.labelSize as 'small'}
            style={{ flex: 'none', width: 100 }}
          >
            <label className="label">Email</label>
          </Field.Label>
          <Field.Body>
            <Field>
              <Input placeholder="you@example.com" size={sz(v.labelSize)} />
              <p className="help">We only use it to sign you in.</p>
            </Field>
          </Field.Body>
        </Field>
      ),
      text: { label: '.field-label > .label' },
      show: { hasLabel: '.field-label > .label' },
      slots: { children: ':scope > .field-body' },
      toVariant: (p, el) => ({
        labelSize:
          ['small', 'medium', 'large'].find(s =>
            el
              .querySelector(':scope > .field-label')
              ?.classList.contains('is-' + s)
          ) ?? 'normal',
      }),
    },
    {
      name: 'Form/Field/Grouped',
      of: Field,
      when: p => p.grouped && !p.horizontal && !p.label,
      description: 'Controls in a row with a gap between them, `grouped`.',
      axes: { grouped: ['true', 'centered', 'right', 'multiline'] },
      width: 320,
      render: v => (
        <Field grouped={v.grouped === 'true' ? true : (v.grouped as 'right')}>
          {v.grouped === 'multiline' ? (
            [
              'Design',
              'Research',
              'Writing',
              'Support',
              'Finance',
              'Sales',
            ].map(t => <Button key={t}>{t}</Button>)
          ) : (
            <>
              <Button color="link">Submit</Button>
              <Button>Cancel</Button>
            </>
          )}
        </Field>
      ),
      slots: { children: held(true) },
      toVariant: p => ({ grouped: String(p.grouped) }),
    },
    {
      name: 'Form/Field/Addons',
      of: Field,
      when: p => p.hasAddons && !p.horizontal && !p.label,
      description: 'Controls joined into one, `hasAddons`.',
      axes: { hasAddons: ['true', 'centered', 'right'] },
      width: 320,
      render: v => (
        <Field
          hasAddons={v.hasAddons === 'true' ? true : (v.hasAddons as 'right')}
        >
          {v.hasAddons === 'true' ? (
            <>
              <Input isExpanded placeholder="Find a project" />
              <Control>
                <Button color="info">Search</Button>
              </Control>
            </>
          ) : (
            ['Yes', 'Maybe', 'No'].map(t => (
              <Control key={t}>
                <Button>{t}</Button>
              </Control>
            ))
          )}
        </Field>
      ),
      slots: { children: held(true) },
      toVariant: p => ({ hasAddons: String(p.hasAddons) }),
    },
  ],
  examples: [
    {
      title: 'Label, help and error',
      note: 'The help text says what to enter. When something is wrong, the same line says how to fix it.',
      render: () => (
        <>
          <Field label="Username">
            <Input placeholder="Pick a username" />
            <p className="help">4 to 20 letters or numbers</p>
          </Field>
          <Field label="Email">
            <Input color="danger" defaultValue="dana@" />
            <p className="help is-danger">Add the part after the @</p>
          </Field>
        </>
      ),
    },
    {
      title: 'Horizontal form',
      note: 'The label column takes a sixth of the width.',
      width: 640,
      render: () => (
        <div style={{ width: 624 }}>
          <Field horizontal label="Full name">
            <Field>
              <Input placeholder="As it is on your card" />
            </Field>
          </Field>
          <Field horizontal label="Country">
            <Field narrow>
              <Select aria-label="Country">
                <option>Canada</option>
              </Select>
            </Field>
          </Field>
          <Field horizontal>
            <Field.Label />
            <Field.Body>
              <Field>
                <Control>
                  <Button color="primary">Send message</Button>
                </Control>
              </Field>
            </Field.Body>
          </Field>
        </div>
      ),
    },
    {
      title: 'Grouped',
      note: 'Use `grouped` for the buttons at the end of a form.',
      render: () => (
        <>
          <Field label="Email">
            <Input placeholder="you@example.com" />
          </Field>
          <Field>
            <div style={{ display: 'flex' }}>
              <Checkbox>Remember me</Checkbox>
            </div>
          </Field>
          <Field grouped>
            <Control>
              <Button color="primary">Sign in</Button>
            </Control>
            <Control>
              <Button>Cancel</Button>
            </Control>
          </Field>
        </>
      ),
    },
    {
      title: 'Addons',
      note: 'Use `hasAddons` when the parts make one control.',
      render: () => (
        <>
          <Field hasAddons>
            <Input isExpanded placeholder="Find a project" />
            <Control>
              <Button color="link">Search</Button>
            </Control>
          </Field>
          <Field hasAddons>
            <Select aria-label="Country code">
              <option>+1</option>
            </Select>
            <Input isExpanded placeholder="Phone number" />
          </Field>
        </>
      ),
    },
  ],
  docs: {
    summary:
      'Holds a control together with its label and its help or error text, and lays controls out in a row.',
    anatomy: [
      [
        'label',
        'What to enter. Turn it off with `hasLabel` when a horizontal field already has one.',
      ],
      [
        'children',
        'The slot for the control: an Input, a Select, a group of radios, or anything else.',
      ],
      [
        'message',
        'Help or error text below the control. In code it is the `message` prop of the control.',
      ],
    ],
    usage: [
      'Form/Field stacks the label above the control. Form/Field/Horizontal puts it beside the control.',
      'Form/Field/Grouped puts controls in a row with gaps. Form/Field/Addons joins them.',
      'Set `messageColor` to danger for an error, and give the control in the slot the same color.',
      'In code, a single control can do this by itself: its own `label` and `message` props draw the same field.',
      '`labelSize` changes the label of a horizontal field only.',
      'For `narrow`, let the field hug its content.',
    ],
    dos: [
      'Give every control a label that stays in view.',
      'Write errors that say how to fix the problem.',
      'Use one field for each question.',
    ],
    donts: [
      "Don't use the placeholder as the label.",
      "Don't join controls with addons when they answer different questions.",
    ],
    states: [
      'Errors: `messageColor` danger, with the same `color` on the control.',
      'Loading and disabled belong to the control in the slot.',
    ],
    a11y: [
      'The label names the one control the field holds. A grouped or addons field holds several, so each of them needs a name of its own.',
      'The help text is read with the control when it is its `message`. A loose line of text is not.',
    ],
    props: [
      'horizontal',
      'grouped',
      'hasAddons',
      'narrow',
      'label',
      'labelSize',
      'children',
      'Field.Label.size',
    ],
  },
});
