import { Switch } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS, type KitSet } from 'kit';
const sz = (x: string) => (x === 'normal' ? undefined : (x as 'small'));
const set = (
  name: string,
  description: string,
  extra: object,
  when: (p: any) => boolean,
  states = ['default', 'focused', 'disabled']
): KitSet => ({
  name: 'Form/Switch/' + name,
  of: Switch,
  at: '.switch',
  when,
  description,
  axes: {
    color: ['default', ...COLORS],
    size: ['normal', 'small', 'medium', 'large'],
    state: states,
    checked: ['false', 'true'],
  },
  cols: 'color',
  render: v => (
    <Switch
      color={val(v.color)}
      size={sz(v.size)}
      disabled={v.state === 'disabled'}
      defaultChecked={v.checked === 'true'}
      {...extra}
    >
      Email alerts
    </Switch>
  ),
  force: v =>
    v.state === 'focused' ? { input: ['focus', 'focus-visible'] } : undefined,
  text: { children: '.control-label' },
  show: { hasLabel: '.control-label' },
  code: (_v, p) => ({ children: p.on('hasLabel') && p.text('children') }),
  toVariant: (p, el) => ({
    checked: String(!!el.querySelector('input')?.checked),
    state: el.querySelector('input')?.disabled ? 'disabled' : 'default',
  }),
});
const list = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: 12,
} as const;
export default kit({
  name: 'Switch',
  group: 'Form',
  sets: [
    set(
      'Solid',
      'The filled switch.',
      {},
      p => !p.isOutlined && !p.isThin && !p.isRtl
    ),
    set(
      'Outlined',
      'The switch drawn as an outline, `isOutlined`.',
      { isOutlined: true },
      p => p.isOutlined && !p.isThin && !p.isRtl,
      ['default', 'disabled']
    ),
    set(
      'Thin',
      'The switch with a thin track, `isThin`.',
      { isThin: true },
      p => p.isThin && !p.isOutlined && !p.isRtl,
      ['default', 'disabled']
    ),
    set(
      'Rtl',
      'The label before the switch, `isRtl`, for settings lists.',
      { isRtl: true },
      p => p.isRtl && !p.isThin && !p.isOutlined,
      ['default', 'disabled']
    ),
  ],
  examples: [
    {
      title: 'Settings',
      note: 'Each switch takes effect right away, so there is no Save button.',
      render: () => (
        <div style={list}>
          <Switch defaultChecked>Push notifications</Switch>
          <Switch>Weekly summary</Switch>
          <Switch defaultChecked>Save drafts as I type</Switch>
          <Switch disabled>Early access, for admins only</Switch>
        </div>
      ),
    },
    {
      title: 'Label first',
      note: 'With `isRtl` the label comes first, so the switches line up at the end of each row.',
      render: () => (
        <div style={{ ...list, alignItems: 'flex-end', width: 'fit-content' }}>
          <Switch isRtl color="success" defaultChecked>
            Airplane mode
          </Switch>
          <Switch isRtl color="success">
            Bluetooth
          </Switch>
        </div>
      ),
    },
    {
      title: 'Outlined and thin',
      render: () => (
        <div style={{ display: 'flex', gap: 24 }}>
          <Switch isOutlined color="link" defaultChecked>
            Snap to grid
          </Switch>
          <Switch isThin color="link" defaultChecked>
            Show rulers
          </Switch>
        </div>
      ),
    },
  ],
  docs: {
    summary: 'Turns one setting on or off, right away.',
    anatomy: [
      ['check', 'The track. It takes the `color` when the switch is on.'],
      [
        'before',
        'The round thumb. It moves to the other side when the switch is on.',
      ],
      [
        'label',
        'The `children` property. Say what is on, such as "Push notifications".',
      ],
    ],
    usage: [
      'Choose the set by style: Solid, Outlined, Thin or Rtl. In code these are the `isOutlined`, `isThin` and `isRtl` props.',
      '`isRounded` looks the same as the plain switch, because the track is round already.',
      'For `passiveType`, a color for the off side, set the fill of the track to that color.',
      'For help text below it, put the switch in a Field.',
    ],
    dos: [
      'Use it when the change applies at once.',
      'Word the label so it makes sense for both on and off.',
    ],
    donts: [
      "Don't use it in a form with a Save button. Use Checkbox.",
      "Don't change the label when the switch moves.",
    ],
    states: [
      'checked is on.',
      'focused is the keyboard focus ring, in the Solid set. It looks the same on the others and is not a prop.',
      'disabled is the `disabled` prop. It dims the track and the label.',
    ],
    a11y: [
      'A screen reader announces it as a checkbox unless it has `role="switch"`.',
      'The label text is part of the switch, so a click on it moves the switch. Without text it needs an `aria-label`.',
      'The small and thin switches are shorter than 24 px and keep a clear area below to make up for it. Leave them room below.',
    ],
    props: [
      'color',
      'size',
      'isRounded',
      'isThin',
      'isOutlined',
      'isRtl',
      'passiveType',
      'disabled',
      'message',
      'messageColor',
      'children',
    ],
  },
});
