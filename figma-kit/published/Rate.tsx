import { Field, Rate } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS, type CodeProps } from 'kit';
const C = ['default', ...COLORS] as const;
const WHOLE = ['3', '0', '1', '2', '4', '5'] as const;
const box = (h: HTMLElement) => h.querySelector('.rate');
const part = (el: Element) =>
  el.querySelector<HTMLElement>('.rate-star-partial rect, .rate-icon-partial');
const five = (el: Element) => el.querySelectorAll('.rate-item').length === 5;
/** The value as the stars show it: whole stars, and half of one when one is half full. */
const valueOf = (el: Element) => {
  const n = el.querySelectorAll('.rate-item.is-active').length;
  const r = part(el);
  return r
    ? n +
        (r.matches('rect')
          ? Number(r.getAttribute('width')) / 24
          : parseFloat(r.style.getPropertyValue('--rate-fill-percent')) / 100)
    : n;
};
const extras = {
  showScore: true,
  showText: true,
  texts: ['Poor', 'Fair', 'Good', 'Great', 'Excellent'],
  customText: '128 reviews',
};
const text = {
  score: '.rate-score',
  text: '.rate-text',
  customText: '.rate-custom-text',
};
const show = {
  showScore: { sel: '.rate-score', def: false },
  showText: { sel: '.rate-text', def: false },
  hasCustomText: { sel: '.rate-custom-text', def: false },
};
const own = (p: any) => !p.iconName && !p.customIcon;
const code = (_v: unknown, p: CodeProps) => ({
  showScore: p.on('showScore'),
  showText: p.on('showText'),
  texts: p.on('showText') ? extras.texts : undefined,
  customText: p.on('hasCustomText') ? p.text('customText') : undefined,
  ...p.none('score', 'text'),
});
const base = { of: Rate, at: '.rate', root: box, text, show, code };
export default kit({
  name: 'Rate',
  group: 'Form',
  sets: [
    {
      ...base,
      name: 'Form/Rate',
      description: 'Stars for a rating of 0 to 5.',
      axes: {
        color: C,
        size: ['normal', 'small', 'medium', 'large'],
        value: WHOLE,
      },
      render: v => (
        <Rate
          {...extras}
          color={val(v.color)}
          size={v.size === 'normal' ? undefined : val(v.size)}
          defaultValue={Number(v.value)}
        />
      ),
      when: (p, el) =>
        own(p) && five(el) && !p.disabled && !p.spaced && !part(el),
      toVariant: (_, el) => ({ value: String(valueOf(el)) }),
    },
    {
      ...base,
      name: 'Form/Rate/Half',
      description: 'A rating with half a star, from precision={0.5}.',
      axes: {
        color: C,
        size: ['normal', 'small'],
        value: ['3.5', '0.5', '1.5', '2.5', '4.5'],
      },
      render: v => (
        <Rate
          {...extras}
          precision={0.5}
          color={val(v.color)}
          size={v.size === 'normal' ? undefined : val(v.size)}
          defaultValue={Number(v.value)}
        />
      ),
      when: (p, el) =>
        own(p) &&
        five(el) &&
        !p.disabled &&
        !p.spaced &&
        valueOf(el) % 1 === 0.5,
      toVariant: (_, el) => ({ value: String(valueOf(el)) }),
    },
    {
      ...base,
      name: 'Form/Rate/States',
      description:
        'A rating of 3 under the pointer on the fourth star, with keyboard focus, and disabled.',
      axes: { color: C, state: ['disabled', 'hovered', 'focused'] },
      render: v => (
        <Rate
          {...extras}
          color={val(v.color)}
          defaultValue={3}
          disabled={v.state === 'disabled'}
        />
      ),
      act: async (h, v) => {
        if (v.state !== 'hovered') return;
        const s = h.querySelectorAll('.rate-item')[3];
        for (const e of [
          new PointerEvent('pointerover', {
            bubbles: true,
            pointerType: 'mouse',
          }),
          new MouseEvent('mouseover', { bubbles: true }),
        ])
          s.dispatchEvent(e);
        await new Promise(r => setTimeout(r, 30));
      },
      force: v =>
        v.state === 'focused'
          ? { '.rate': ['focus', 'focus-visible'] }
          : undefined,
      when: (p, el) =>
        own(p) && five(el) && !!p.disabled && !p.spaced && valueOf(el) === 3,
      toVariant: () => ({ state: 'disabled' }),
    },
    {
      ...base,
      name: 'Form/Rate/Spaced',
      description: 'The `spaced` prop: more room between the stars.',
      axes: { color: C, value: WHOLE },
      render: v => (
        <Rate
          {...extras}
          spaced
          color={val(v.color)}
          defaultValue={Number(v.value)}
        />
      ),
      when: (p, el) =>
        own(p) && five(el) && !p.disabled && !!p.spaced && !p.size && !part(el),
      toVariant: (_, el) => ({ value: String(valueOf(el)) }),
    },
    {
      ...base,
      name: 'Form/Rate/Icon',
      code: (v, p) => ({
        ...code(v, p),
        iconName: p.icon('icon 1'),
        ...p.none('icon 2', 'icon 3', 'icon 4', 'icon 5'),
      }),
      description:
        'A rating drawn with another icon, from iconName. Swap all five for one of your own.',
      axes: { color: C, value: WHOLE },
      render: v => (
        <Rate
          {...extras}
          iconName="heart"
          iconVariant="solid"
          color={val(v.color)}
          defaultValue={Number(v.value)}
        />
      ),
      swap: Object.fromEntries(
        [1, 2, 3, 4, 5].map(n => [`icon ${n}`, `.rate-item:nth-child(${n})`])
      ),
      when: (p, el) =>
        !!p.iconName &&
        five(el) &&
        !p.disabled &&
        !p.spaced &&
        !p.size &&
        !part(el),
      toVariant: (_, el) => ({ value: String(valueOf(el)) }),
    },
  ],
  examples: [
    {
      title: 'An average',
      note: 'Small stars with the number beside them. Use Half when the average is not a whole number.',
      render: () => (
        <Rate
          size="small"
          precision={0.5}
          defaultValue={4.5}
          showScore
          customText="128 reviews"
        />
      ),
    },
    {
      title: 'Asking for one',
      render: () => (
        <Rate
          label="How was your stay?"
          defaultValue={4}
          showText
          texts={['Poor', 'Fair', 'Good', 'Great', 'Excellent']}
          size="medium"
          message="You can change it for 30 days."
        />
      ),
    },
    {
      title: 'Another icon',
      render: () => (
        <Field label="How much do you like this recipe?">
          <Rate
            iconName="heart"
            iconVariant="solid"
            color="danger"
            defaultValue={3}
          />
        </Field>
      ),
    },
  ],
  docs: {
    summary: 'Asks for a rating, or shows one, as a row of stars.',
    anatomy: [
      ['items', 'The stars. In code `max` sets how many there are.'],
      [
        'score',
        'Optional. The value as a number. Turn it on with `showScore`.',
      ],
      ['text', 'Optional. A word for the value. Turn it on with `showText`.'],
      [
        'customText',
        'Optional. Any other text, such as the number of reviews. Turn it on with `hasCustomText`.',
      ],
    ],
    usage: [
      'Use Half for a value with half a star. In code `precision` sets the step.',
      'Use Icon for another icon, and swap all five at once. In code `iconName` sets it.',
      'The score and text do not follow the value in Figma, so edit them in the instance.',
      'To show fewer than five stars, hide the last ones.',
      'For a disabled rating with another value or size, set the opacity of the instance to 50%.',
    ],
    dos: [
      'Say what is being rated in the label.',
      'Show the number too when the stars stand for an average.',
    ],
    donts: [
      "Don't change the color with the value. Green for a good rating and red for a bad one says nothing new.",
      "Don't use stars for a yes or no question.",
    ],
    states: [
      'hovered shows the stars up to the pointer in the hover color, a tenth larger.',
      'focused is the keyboard focus ring around the whole row.',
      'disabled is the `disabled` prop. It dims the row.',
    ],
    a11y: [
      'The stars are a radio group, named by the label.',
      'The arrow keys change the value, Home sets it to 0 and End to the maximum.',
      'A screen reader says the star, such as "3 stars". Set `labels` for another language.',
      'The color says nothing to a screen reader, so put the meaning in the text.',
    ],
  },
});
