import { ColorPicker } from '@allxsmith/bestax-bulma';
import { kit, COLORS } from 'kit';
// The button only shows in a browser that can pick a color from the screen.
if (typeof window !== 'undefined')
  (window as any).EyeDropper ??= class {
    open() {
      return Promise.reject(new Error('closed'));
    }
  };
const VALUE = 'hsl(202, 67%, 36%)',
  SOFT = 'hsla(202, 67%, 36%, 0.6)',
  BOOL = ['false', 'true'] as const,
  STATES = ['default', 'focused', 'disabled'] as const;
const box = (name: string, css: string, pin?: string) => {
  const d = document.createElement('div');
  d.dataset.kitName = name;
  d.style.cssText = `position:absolute;box-sizing:border-box;${css}`;
  if (pin) d.dataset.kitPin = pin;
  return d;
};
/** The squares that show through a see-through color, as a picture: Figma has no repeating pattern of this kind. */
const checker = (w: number, h: number, c: number) => {
  let d = '';
  for (let y = 0; y * c < h; y++)
    for (let x = 0; x * c < w; x++)
      if ((x + y) % 2) d += `M${x * c} ${y * c}h${c}v${c}h-${c}z`;
  const t = document.createElement('div');
  t.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="position:absolute;left:0;top:0;display:block"><rect width="${w}" height="${h}" style="fill:var(--bulma-scheme-main)"/><path d="${d}" style="fill:var(--bulma-border)"/></svg>`;
  const s = t.firstElementChild as HTMLElement;
  s.dataset.kitName = 'checkerboard';
  s.dataset.kitPin = 'MIN MIN';
  return s;
};
/** Keeps the knob round and on its value at any size: it sits in the middle of a see-through box, which scales in place. */
const hold = (t: HTMLElement) => {
  const up = t.parentElement!,
    a = t.getBoundingClientRect(),
    b = up.getBoundingClientRect(),
    flat = up.matches('.color-slider'),
    h = flat ? b.height : 40;
  const at = box(
    'value',
    `left:${a.left + a.width / 2 - b.left - 20}px;top:${flat ? 0 : a.top + a.height / 2 - b.top - 20}px;width:40px;height:${h}px`,
    flat ? 'SCALE CENTER' : 'SCALE SCALE'
  );
  t.before(at);
  at.append(t);
  t.style.cssText += `;margin:0;left:${20 - a.width / 2}px;top:${h / 2 - a.height / 2}px`;
};
/** The knob's two thin dark lines are shadows in the browser. Here each is a ring. */
const knob = (h: Element) =>
  h
    .querySelectorAll<HTMLElement>('.color-area-thumb, .color-slider-thumb')
    .forEach(t => {
      t.style.boxShadow = 'none';
      t.dataset.kitPin = 'CENTER CENTER';
      t.querySelectorAll<HTMLElement>('input').forEach(i => {
        i.style.display = 'none';
      });
      const line = 'border:1px solid hsla(0,0%,0%,.45);border-radius:50%;';
      t.append(
        box('edge-outer', line + 'inset:-4px', 'STRETCH STRETCH'),
        box('edge-inner', line + 'inset:0', 'STRETCH STRETCH')
      );
      hold(t);
    });
/** A swatch: one flat color, over the squares when it is see-through. With no color at all its edge is a border, since Figma draws no inner shadow in an empty box. */
const chips = (h: Element) =>
  h.querySelectorAll<HTMLElement>('.color-swatch').forEach(s => {
    const see = /hsla|transparent/.test(
      s.style.getPropertyValue('--color-swatch-color')
    );
    s.style.background = 'none';
    if (!see) {
      s.style.background = 'var(--color-swatch-color)';
      return;
    }
    const r = s.getBoundingClientRect(),
      edge = getComputedStyle(s).boxShadow;
    s.style.boxShadow = 'none';
    s.style.position = 'relative';
    s.style.overflow = 'hidden';
    s.prepend(
      checker(Math.ceil(r.width), Math.ceil(r.height), 8),
      box(
        'color',
        `inset:0;border-radius:inherit;background:var(--color-swatch-color);${/transparent/.test(s.style.getPropertyValue('--color-swatch-color')) ? 'border:1px solid ' + (edge.match(/^[a-z]+\([^)]*\)/)?.[0] ?? 'transparent') : 'box-shadow:' + edge}`,
        'STRETCH STRETCH'
      )
    );
  });
export const draw = (h: Element) => {
  knob(h);
  chips(h);
  h.querySelectorAll<HTMLElement>('.color-area').forEach(a => {
    a.style.background =
      'linear-gradient(to top, #000, rgba(0,0,0,.004)), linear-gradient(to right, #fff, hsl(var(--color-picker-hue) 100% 50%))';
  });
  h.querySelectorAll<HTMLElement>('.color-slider-track').forEach(t => {
    t.dataset.kitPin = 'STRETCH CENTER';
    if (!t.parentElement!.matches('.is-alpha')) return;
    const edge = getComputedStyle(t).boxShadow;
    t.style.background = 'none';
    t.style.boxShadow = 'none';
    t.style.overflow = 'hidden';
    t.append(
      checker(600, 12, 6),
      box(
        'color',
        `inset:0;border-radius:inherit;background:linear-gradient(to right, rgb(var(--color-picker-rgb) / .004), rgb(var(--color-picker-rgb)));box-shadow:${edge}`,
        'STRETCH STRETCH'
      )
    );
  });
};
const off = (_: any, el: Element) => ({
  state: el.matches('.is-disabled') ? 'disabled' : 'default',
});
const ring = (v: Record<string, string>) =>
  v.state === 'focused'
    ? { 'input[type=range]': ['focus', 'focus-visible'] }
    : undefined;
const hueOf = (el: Element) =>
  (
    el.getAttribute('title') ??
    el.getAttribute('aria-label') ??
    ''
  ).toLowerCase();
const on = (el: Element) => {
  const c = el.querySelector('.color-picker-swatch.is-checked');
  return c ? hueOf(c) : 'none';
};
const theme = (c: string) =>
  c === 'none'
    ? 'hsl(202, 30%, 50%)'
    : getComputedStyle(document.documentElement)
        .getPropertyValue(`--bulma-${c}`)
        .trim();
const wrap = (
  kids: React.ReactNode,
  v: Record<string, string>,
  more: object = {}
) => (
  <ColorPicker
    aria-label="Color"
    defaultValue={VALUE}
    disabled={v.state === 'disabled' || v.disabled === 'true'}
    {...more}
  >
    {kids}
  </ColorPicker>
);
const mine = (el: Element) => {
  const b = el.closest('.color-picker');
  return (
    !b ||
    !b.querySelector('.color-area') ||
    Math.round(
      +getComputedStyle(b.querySelector('.color-area')!).getPropertyValue(
        '--color-picker-hue'
      )
    ) === 202
  );
};
const field = (el: Element) => el.querySelector('input');
/** One property for each kind of value: a shared one would put the same text in all of them. */
const words =
  (kind: 'value' | 'alpha value' | 'invalid value') => (el: Element) => {
    const i = field(el);
    return i &&
      kind ===
        (i.matches('.is-danger')
          ? 'invalid value'
          : /^hsla/.test(i.value)
            ? 'alpha value'
            : 'value')
      ? i
      : null;
  };
export default kit({
  name: 'ColorPicker',
  group: 'Form',
  sets: [
    {
      name: 'Form/ColorPicker/Area',
      of: ColorPicker.Area,
      at: '.color-area',
      root: h => h.querySelector('.color-area'),
      description:
        'The square: across for how strong the color is, up for how bright. For another hue, change the last stop of the gradient that goes across.',
      width: 256,
      axes: { state: STATES },
      render: v => wrap(<ColorPicker.Area />, v),
      act: draw,
      force: ring,
      toVariant: off,
      when: (_, el) => mine(el),
    },
    {
      name: 'Form/ColorPicker/HueSlider',
      of: ColorPicker.HueSlider,
      at: '.color-slider.is-hue',
      root: h => h.querySelector('.color-slider'),
      description:
        'Picks the hue. To move the knob, detach the instance and move the layer called value.',
      width: 256,
      axes: { state: STATES },
      render: v => wrap(<ColorPicker.HueSlider />, v),
      act: draw,
      force: ring,
      toVariant: off,
      when: (_, el) => mine(el),
    },
    {
      name: 'Form/ColorPicker/AlphaSlider',
      of: ColorPicker.AlphaSlider,
      at: '.color-slider.is-alpha',
      root: h => h.querySelector('.color-slider'),
      description:
        'Picks how see-through the color is. In code it comes with the `alpha` prop.',
      width: 256,
      axes: { state: STATES },
      render: v =>
        wrap(<ColorPicker.AlphaSlider />, v, {
          alpha: true,
          defaultValue: SOFT,
        }),
      act: draw,
      force: ring,
      toVariant: off,
      when: (_, el) => mine(el),
    },
    {
      name: 'Form/ColorPicker/Swatch',
      code: 'ColorPicker.Swatches draws one for each color in `swatches`.',
      of: ColorPicker.Swatches,
      at: '.color-picker-swatch',
      root: h => h.querySelector('.color-picker-swatch'),
      description:
        'One ready-made color. For a color that is not in the list, change the fill of the instance.',
      axes: { color: COLORS, state: ['default', 'checked', 'focused'] },
      render: v =>
        wrap(<ColorPicker.Swatches />, v, {
          swatches: [
            {
              color: `var(--bulma-${v.color})`,
              label: v.color[0].toUpperCase() + v.color.slice(1),
            },
          ],
          defaultValue: theme(v.state === 'checked' ? v.color : 'none'),
        }),
      act: h => {
        h.querySelectorAll(
          '.color-picker-swatch:not(.is-checked) .color-swatch > span'
        ).forEach(c => c.remove());
        draw(h);
      }, // the check is there in code, and hidden until it is chosen force: v => (v.state === 'focused' ? { '.color-picker-swatch': ['focus', 'focus-visible'] } : undefined),
      when: (_, el) => (COLORS as readonly string[]).includes(hueOf(el)),
      toVariant: (_, el) => ({
        color: hueOf(el),
        state: el.matches('.is-checked') ? 'checked' : 'default',
      }),
    },
    {
      name: 'Form/ColorPicker/Swatches',
      code: () => <ColorPicker.Swatches />,
      of: ColorPicker.Swatches,
      at: '.color-picker-swatches',
      root: h => h.querySelector('.color-picker-swatches'),
      description:
        'The ready-made colors: here the six theme colors, which swatches="bulma" gives.',
      width: 256,
      axes: { checked: ['none', ...COLORS], disabled: BOOL },
      render: v =>
        wrap(<ColorPicker.Swatches />, v, {
          swatches: 'bulma',
          defaultValue: theme(v.checked),
        }),
      act: draw,
      when: (_, el) => [...el.children].map(hueOf).join() === COLORS.join(),
      toVariant: (_, el) => ({
        checked: on(el),
        disabled: String(el.getAttribute('aria-disabled') === 'true'),
      }),
    },
    {
      name: 'Form/ColorPicker/Input',
      code: (_v, p) => {
        p.none('value', 'alpha value', 'invalid value');
        return <ColorPicker.Input />;
      },
      of: ColorPicker.Input,
      at: '.color-picker-value',
      root: h => h.querySelector('.color-picker-value'),
      description:
        'The color in words, which can be typed, with a swatch of it and the eye dropper.',
      width: 256,
      axes: {
        alpha: BOOL,
        eyeDropper: BOOL,
        state: ['default', 'focused', 'invalid', 'disabled'],
      },
      render: v =>
        wrap(<ColorPicker.Input />, v, {
          alpha: v.alpha === 'true',
          eyeDropper: v.eyeDropper === 'true',
          defaultValue: v.alpha === 'true' ? SOFT : VALUE,
        }),
      act: (h, v) => {
        if (v.state === 'invalid') {
          field(h)!.classList.add('is-danger');
          field(h)!.value = 'hsl(202, 67';
        }
        draw(h);
      },
      force: v =>
        v.state === 'focused'
          ? { 'input.input': ['focus', 'focus-visible'] }
          : undefined,
      text: {
        value: words('value'),
        'alpha value': words('alpha value'),
        'invalid value': words('invalid value'),
      },
      when: (_, el) => mine(el),
      toVariant: (_, el) => ({
        alpha: String(/hsla/.test(field(el)?.value ?? '')),
        eyeDropper: String(!!el.querySelector('button')),
        state: field(el)?.disabled
          ? 'disabled'
          : field(el)?.matches('.is-danger')
            ? 'invalid'
            : 'default',
      }),
    },
    {
      name: 'Form/ColorPicker',
      of: ColorPicker,
      at: '.color-picker',
      root: h => h.querySelector('.color-picker'),
      description:
        'The whole picker: the square, the sliders, the value and the ready-made colors.',
      width: 256,
      cols: 'disabled',
      axes: { alpha: BOOL, swatches: BOOL, eyeDropper: BOOL, disabled: BOOL },
      render: v =>
        wrap(undefined, v, {
          alpha: v.alpha === 'true',
          eyeDropper: v.eyeDropper === 'true',
          swatches: v.swatches === 'true' ? 'bulma' : undefined,
          defaultValue: v.alpha === 'true' ? SOFT : VALUE,
        }),
      act: draw,
      when: (p, el) =>
        !p.children && mine(el) && (!p.swatches || p.swatches === 'bulma'),
      toVariant: (p, el) => ({
        alpha: String(!!p.alpha),
        swatches: String(!!p.swatches),
        eyeDropper: String(!!p.eyeDropper),
        disabled: String(el.matches('.is-disabled')),
      }),
    },
  ],
  examples: [
    {
      title: 'A brand color',
      note: 'Ready-made colors first help people who do not want to mix their own.',
      render: () => (
        <ColorPicker
          label="Brand color"
          swatches="bulma"
          defaultValue={VALUE}
          message="Used for buttons and links in your shop."
        />
      ),
    },
    {
      title: 'A see-through color',
      note: 'With alpha there is a second slider, and the value says how see-through it is.',
      render: () => (
        <ColorPicker label="Highlight" alpha eyeDropper defaultValue={SOFT} />
      ),
    },
    {
      title: 'Only the ready-made colors',
      note: 'Its parts can be used alone or in another order.',
      render: () => (
        <ColorPicker
          label="Label color"
          swatches="bulma"
          defaultValue="hsl(202, 30%, 50%)"
          message="Colors help you find a label in a long list."
        >
          <ColorPicker.Swatches />
        </ColorPicker>
      ),
    },
    {
      title: 'Not available',
      render: () => (
        <ColorPicker
          label="Brand color"
          disabled
          defaultValue={VALUE}
          message="Your plan uses the standard colors."
        />
      ),
    },
  ],
  docs: {
    summary:
      'Lets people pick any color: by eye, by number, or from a few ready-made ones.',
    anatomy: [
      [
        'area',
        'The square. Across is how strong the color is, up is how bright.',
      ],
      ['hue slider', 'The color itself, along the rainbow.'],
      ['alpha slider', 'How see-through it is. It comes with `alpha`.'],
      [
        'input',
        'The color in words, with a swatch. People can type here too. Its text is the `value` property, or `alpha value` with alpha.',
      ],
      [
        'eye dropper',
        'Takes a color from the screen. Turn it on with `eyeDropper`.',
      ],
      [
        'swatches',
        'Ready-made colors. In code `swatches` takes a list, or "bulma" for the theme colors.',
      ],
    ],
    usage: [
      'Use Form/ColorPicker for the whole, and the sets named after its parts to build another order.',
      'The knobs do not follow the value. Detach the instance and move the layer called value, and change the gradient for another hue.',
      'For a form with little room, use ColorInput, which opens the same picker in a panel.',
      'Only some browsers have an eye dropper, and the button stays away in the others.',
      'Put a label above and help text below with Field, as in the examples.',
    ],
    dos: [
      'Offer ready-made colors when most people want one of them.',
      'Show what the color does, such as a button that takes it.',
    ],
    donts: [
      "Don't use it when only a few colors are allowed. Show the swatches alone.",
    ],
    states: [
      'focused shows the ring on a knob, as it looks for the keyboard.',
      'invalid is text the picker can not read. It goes back to the last color when people leave the field.',
      'disabled is the `disabled` prop.',
    ],
    a11y: [
      'The square and the sliders work from the keyboard: arrows move by 1, with Shift by 10.',
      'A press anywhere on the square or a track sets the color, so nobody has to drag.',
      'Each swatch has a name, and the chosen one has a check and a ring as well as its color.',
      'The value is always there in words.',
      'The label names the group, and the help text is read with it.',
    ],
  },
});
