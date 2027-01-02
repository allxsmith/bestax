import { Slider, Field, Control, Icon } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS, type CodeProps } from 'kit';
const steps = [50, 0, 25, 75, 100] as const;
const THUMB: Record<string, number> = {
  small: 16,
  default: 20,
  normal: 20,
  medium: 24,
  large: 28,
};
const el = (name: string, css: string, kids: Element[] = []) => {
  const d = document.createElement('div');
  d.dataset.kitName = name;
  d.style.cssText = css;
  d.append(...kids);
  return d;
};
/** The browser paints the thumb itself, so a box that looks like it takes its place. The empty boxes beside it share the rest of the track, which keeps the thumb on its value at any width. The bubble hangs on the thumb. */
const draw = (host: Element, v: Record<string, string>) => {
  const root = host.querySelector<HTMLElement>('.slider');
  if (!root) return;
  const has = (c: string) => root.classList.contains(c),
    up = has('is-vertical'),
    range = has('is-range'),
    r = root.getBoundingClientRect();
  const px = THUMB[v.size ?? 'normal'],
    fill = 'var(--bulma-slider-fill-color)',
    track = 'var(--bulma-slider-track-color)',
    dir = up ? 'to top' : 'to right';
  const inputs = [...root.querySelectorAll('input')],
    at = inputs.map(i => +i.value),
    outs = [...root.querySelectorAll<HTMLElement>('.slider-output')];
  const line = range
      ? root.querySelector<HTMLElement>('.slider-track')!
      : inputs[0],
    b = line.getBoundingClientRect(),
    ls = getComputedStyle(line),
    radius = ls.borderRadius,
    opacity = range ? '1' : ls.opacity;
  const thumb = (i: number) => {
    const on = i === 0 && /hovered|focused/.test(v.state ?? ''),
      ring = on && v.state === 'focused';
    const t = el(
      'thumb',
      `position:relative;flex:none;box-sizing:border-box;width:${px}px;height:${px}px;border-radius:50%;background:var(--bulma-slider-thumb-color);border:2px solid ${on ? fill : 'var(--bulma-slider-thumb-border)'};box-shadow:${ring ? '0 0 0 3px hsla(var(--bulma-primary-h),var(--bulma-primary-s),50%,.3)' : '0 2px 4px rgba(0,0,0,.1)'};${v.state === 'hovered' ? 'scale:1.1' : ''}`
    );
    return t;
  };
  const bubble = (i: number) => {
    const o = outs[i],
      f = at[i] / 100,
      w = o.getBoundingClientRect().width,
      mid = px / 2 + f * (r.width - px),
      low = mid - w / 2 < 0,
      high = mid + w / 2 > r.width;
    o.classList.remove('is-flipped', 'is-flipped-left');
    o.dataset.kitName = 'output';
    const room = (css: string) =>
      el('room', `position:absolute;display:flex;${css}`, [o]);
    o.style.cssText = `position:relative;top:auto;bottom:auto;left:auto;right:auto;inset-inline-start:auto;transform:none;--slider-output-arrow-offset:${low ? px / 2 + 'px' : high ? `calc(100% - ${px / 2}px)` : '50%'}`;
    return el(
      'thumb-place',
      `position:relative;flex:none;width:${px}px;height:${px}px`,
      [
        up
          ? room(`left:${px + 8}px;top:0;height:${px}px;align-items:center`)
          : room(
              `bottom:${b.top - r.top + b.height / 2 + px / 2 + 6}px;${low ? 'left:0' : high ? 'right:0' : `left:${px / 2 - 60}px`};width:120px;justify-content:${low ? 'flex-start' : high ? 'flex-end' : 'center'}`
            ),
      ]
    );
  };
  const gap = (n: number) =>
    Array.from({ length: n / 25 }, () =>
      el('space', 'flex:1 1 0;align-self:stretch')
    );
  const one = (make: (i: number) => Element, i: number) => {
    const o = [...gap(at[i]), make(i), ...gap(100 - at[i])];
    return up ? o.reverse() : o;
  };
  // each thumb of a range travels the whole track by itself, so each has its own row
  const row = (make: (i: number) => Element) =>
    range
      ? at.map((_, i) => {
          const d = el(
            i ? 'high' : 'low',
            `position:absolute;inset:0;display:flex;flex-direction:${up ? 'column' : 'row'};align-items:center`,
            one(make, i)
          );
          d.dataset.kitPin = 'STRETCH STRETCH';
          return d;
        })
      : one(make, 0);
  const bg = range
    ? `linear-gradient(${dir},${track} 0%,${track} ${at[0]}%,${fill} ${at[0]}%,${fill} ${at[1]}%,${track} ${at[1]}%,${track} 100%)`
    : `linear-gradient(${dir},${fill} 0%,${fill} ${at[0]}%,${track} ${at[0]}%,${track} 100%)`;
  const layer = (name: string, css: string, kids: Element[]) => {
    const d = el(
      name,
      `position:absolute;left:${b.left - r.left}px;top:${b.top - r.top}px;width:${b.width}px;height:${b.height}px;display:flex;flex-direction:${up ? 'column' : 'row'};align-items:center;justify-content:center;${css}`,
      kids
    );
    d.dataset.kitPin = up ? 'CENTER STRETCH' : 'STRETCH MIN';
    return d;
  };
  const box = layer(
      'track',
      `border-radius:${radius};background:${bg};opacity:${opacity}`,
      row(thumb)
    ),
    bubbles = outs.length ? [layer('outputs', '', row(bubble))] : [];
  root.style.height = r.height + 'px';
  root.style.width = r.width + 'px';
  inputs.forEach(i => i.remove());
  if (range) line.remove();
  const ticks = root.querySelector('.slider-ticks');
  root.append(box, ...bubbles);
  if (ticks) root.append(ticks);
  root.querySelectorAll<HTMLElement>('.slider-ticks').forEach(t => {
    t.dataset.kitPin = 'STRETCH MIN';
  });
  root.querySelectorAll<HTMLElement>('.slider-tick').forEach(t => {
    t.dataset.kitPin = 'SCALE MIN';
  });
};
const at = (v: Record<string, string>) => +v.value;
const near = (p: any) => {
  const lo = p.min ?? 0,
    hi = p.max ?? 100,
    x = p.value ?? p.defaultValue ?? (lo + hi) / 2;
  return { value: String(Math.round(((x - lo) / (hi - lo)) * 4) * 25) };
};
const kind = (p: any) =>
  p.orientation === 'vertical'
    ? 'up'
    : p.range
      ? 'range'
      : p.ticks || p.marks
        ? 'ticks'
        : 'plain';
const MARKS = [
  { value: 0, label: 'Off' },
  { value: 25, label: 'Low' },
  { value: 50, label: 'Medium' },
  { value: 75, label: 'High' },
  { value: 100, label: 'Max' },
];
const base = {
  of: Slider,
  at: '.slider',
  root: (h: HTMLElement) => h.querySelector('.slider'),
  act: draw,
} as const;
const shown = (e: Element) =>
  e.querySelector('[data-kit-name=outputs]') ??
  (e.classList.contains('has-output-always')
    ? e.querySelector('.slider-output')
    : null);
const color = ['default', ...COLORS],
  bubbleProps = {
    text: { output: '.slider-output' },
    show: { showOutput: { sel: shown, def: false } },
  };
const off = (e: Element) => e.classList.contains('is-disabled');
const one = (v: Record<string, string>, p: CodeProps) => ({
  value: undefined,
  defaultValue: Number(v.value),
  tooltip: undefined,
  showOutput: p.on('showOutput'),
  ...p.none('output'),
});
export default kit({
  name: 'Slider',
  group: 'Form',
  sets: [
    {
      ...base,
      ...bubbleProps,
      name: 'Form/Slider',
      code: one,
      when: (p: any, e) => kind(p) === 'plain' && !off(e),
      description:
        'Picks a number by dragging. Set the width of the instance to fill.',
      width: 280,
      axes: {
        color,
        size: ['normal', 'small', 'medium', 'large'],
        value: [...steps],
      },
      toVariant: near,
      render: v => (
        <Slider
          aria-label="Value"
          color={val(v.color)}
          size={val(v.size)}
          value={at(v)}
          tooltip="always"
        />
      ),
    },
    {
      ...base,
      ...bubbleProps,
      name: 'Form/Slider/States',
      code: one,
      when: (p: any, e) => kind(p) === 'plain' && off(e),
      description:
        'The slider while the pointer is on its thumb, with keyboard focus, and disabled.',
      width: 280,
      axes: {
        state: ['disabled', 'hovered', 'focused'],
        color,
        value: [...steps],
      },
      toVariant: p => ({ ...near(p), state: 'disabled' }),
      render: v => (
        <Slider
          aria-label="Value"
          color={val(v.color)}
          disabled={v.state === 'disabled'}
          value={at(v)}
          tooltip="always"
        />
      ),
    },
    {
      ...base,
      name: 'Form/Slider/Range',
      code: (_v, p) => ({
        value: undefined,
        defaultValue: [p.number('output low'), p.number('output high')],
        tooltip: undefined,
        showOutput: p.on('showOutput'),
      }),
      when: (p: any) => kind(p) === 'range',
      description:
        'Two thumbs on one track, for a lowest and a highest value. In code this is the `range` prop.',
      width: 280,
      axes: {
        color,
        size: ['normal', 'small', 'medium', 'large'],
        disabled: ['false', 'true'],
      },
      render: v => (
        <Slider
          range
          aria-label="Values"
          color={val(v.color)}
          size={val(v.size)}
          disabled={v.disabled === 'true'}
          value={[25, 75]}
          tooltip="always"
        />
      ),
      text: {
        'output low': '.slider-output-low',
        'output high': '.slider-output-high',
      },
      show: { showOutput: { sel: shown, def: false } },
    },
    {
      ...base,
      ...bubbleProps,
      name: 'Form/Slider/Ticks',
      code: (v, p) => ({
        ...one(v, p),
        marks: MARKS.map((m, i) => ({ ...m, label: p.text(`mark ${i + 1}`) })),
      }),
      when: (p: any) => kind(p) === 'ticks',
      description:
        'A slider with marks along the track. In code these are the ticks and marks props.',
      width: 280,
      axes: { color, value: [...steps] },
      toVariant: near,
      render: v => (
        <Slider
          aria-label="Value"
          color={val(v.color)}
          value={at(v)}
          tooltip="always"
          marks={MARKS}
        />
      ),
      text: {
        ...bubbleProps.text,
        ...Object.fromEntries(
          MARKS.map((_, i) => [
            `mark ${i + 1}`,
            `.slider-tick:nth-child(${i + 1}) .slider-tick-label`,
          ])
        ),
      },
    },
    {
      ...base,
      ...bubbleProps,
      name: 'Form/Slider/Vertical',
      code: one,
      when: (p: any) => kind(p) === 'up',
      description: 'An upright slider. In code this is orientation="vertical".',
      axes: { color, value: [...steps] },
      toVariant: near,
      render: v => (
        <Slider
          aria-label="Value"
          color={val(v.color)}
          value={at(v)}
          orientation="vertical"
          tooltip="always"
        />
      ),
    },
  ],
  examples: [
    {
      title: 'Volume',
      note: 'Show the value next to the slider, or above the thumb with `showOutput`.',
      render: () => (
        <Field label="Volume">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Icon name="volume-high" />
            <div style={{ flex: 1 }}>
              <Slider defaultValue={75} aria-label="Volume" />
            </div>
            <span>75%</span>
          </div>
        </Field>
      ),
    },
    {
      title: 'Price range',
      render: () => (
        <Field label="Price per night">
          <div style={{ paddingTop: 36 }}>
            <Slider
              range
              color="link"
              min={0}
              max={400}
              step={10}
              defaultValue={[100, 300]}
              tooltip="always"
              formatOutput={n => '$' + n}
            />
          </div>
        </Field>
      ),
    },
    {
      title: 'Fan speed',
      note: 'Marks name the steps when the number itself says little.',
      render: () => (
        <Slider
          label="Fan speed"
          color="info"
          step={25}
          defaultValue={50}
          marks={MARKS}
        />
      ),
    },
    {
      title: 'Equalizer',
      render: () => (
        <div style={{ display: 'flex', gap: 48 }}>
          {(
            [
              ['Bass', 75],
              ['Mid', 50],
              ['Treble', 25],
            ] as const
          ).map(([n, x]) => (
            <div key={n} style={{ width: 48, textAlign: 'center' }}>
              <Control
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  marginBottom: 12,
                }}
              >
                <Slider
                  orientation="vertical"
                  color="success"
                  defaultValue={x}
                  aria-label={n}
                />
              </Control>
              <div>{n}</div>
            </div>
          ))}
        </div>
      ),
    },
  ],
  docs: {
    summary:
      'Picks a number, or a range of numbers, where getting close is good enough.',
    anatomy: [
      ['track', 'The line. The part up to the value takes the `color`.'],
      ['thumb', 'The round handle people drag.'],
      [
        'output',
        'A bubble with the value. Turn it on with `showOutput`. In code it shows on hover and focus, or always with `tooltip="always"`.',
      ],
      ['marks', 'Small lines with labels at chosen values, in the Ticks set.'],
    ],
    usage: [
      'Choose the set: Slider, Range for two thumbs, Ticks for marks, Vertical for an upright one. States holds the pointer, focus and disabled pictures.',
      'Set the width to fill. The thumb stays on its value.',
      'The kit draws 0, 25, 50, 75 and 100. Pick the nearest one.',
      'For a disabled slider in another size, set its opacity to 50%.',
      '`isRounded` makes the ends of the track fully round, and `isCircle` makes the thumb a fifth larger.',
      'Leave 24 px above a slider whose bubble shows.',
    ],
    dos: [
      'Show the value as text when it matters.',
      'Say what the ends mean, or show their numbers.',
    ],
    donts: [
      "Don't use it for an exact number. Use Numberinput, or put one beside it.",
      "Don't use it for two or three choices. Use Radios or SegmentedControl.",
    ],
    states: [
      'hovered and focused color the edge of the thumb. Hover makes it a tenth larger, and focus adds a ring, which is primary in every color.',
      'disabled is the `disabled` prop. It dims the whole slider.',
    ],
    a11y: [
      'The arrow keys move the thumb by one step. Home and End go to the ends.',
      'Each slider needs a name: its `label`, the label of its Field, or an `aria-label`. In a range, each thumb says minimum or maximum after that name.',
      '`formatOutput` is also what a screen reader says, so a value such as $100 is read with its unit.',
      'The thumb is smaller than 24 px in the normal and small sizes. Keep other controls away from it.',
    ],
    props: [
      'color',
      'size',
      'range',
      'value',
      'min',
      'max',
      'step',
      'showOutput',
      'tooltip',
      'ticks',
      'marks',
      'orientation',
      'isRounded',
      'isCircle',
      'disabled',
      'label',
      'message',
      'messageColor',
    ],
  },
});
