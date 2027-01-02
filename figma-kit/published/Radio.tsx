import { useId } from 'react';
import { Radio } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS } from 'kit';
const sz = (x: string) => (x === 'normal' ? undefined : (x as 'small'));
/** The light and the dark picture of an example share one page, so each needs a name of its own. */
const Apart = ({ children }: { children: (name: string) => React.ReactNode }) =>
  children(useId());
export default kit({
  name: 'Radio',
  group: 'Form',
  sets: [
    {
      name: 'Form/Radio',
      code: (_v, p) => ({
        name: undefined,
        children: p.on('hasLabel') && p.text('children'),
      }),
      of: Radio,
      description: 'One choice out of a few. Use it in a group, never alone.',
      axes: {
        color: ['default', ...COLORS],
        size: ['normal', 'small', 'medium', 'large'],
        state: ['default', 'focused', 'disabled'],
        checked: ['false', 'true'],
      },
      cols: 'color',
      render: v => (
        <Radio
          name={Object.values(v).join('-')}
          color={val(v.color)}
          size={sz(v.size)}
          disabled={v.state === 'disabled'}
          defaultChecked={v.checked === 'true'}
        >
          Standard delivery
        </Radio>
      ),
      force: v =>
        v.state === 'focused'
          ? { input: ['focus', 'focus-visible'] }
          : undefined,
      text: { children: '.control-label' },
      show: { hasLabel: '.control-label' },
      toVariant: (p, el) => ({
        size: (f =>
          f < 14 ? 'small' : f < 18 ? 'normal' : f < 22 ? 'medium' : 'large')(
          parseFloat(getComputedStyle(el).fontSize)
        ),
        checked: String(!!el.querySelector('input')?.checked),
        state: el.querySelector('input')?.disabled ? 'disabled' : 'default',
      }),
    },
  ],
  examples: [
    {
      title: 'Pick one',
      note: 'Put the radios in a Radios group, or stack them when the labels are long.',
      render: () => (
        <Apart>
          {n => (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: 8,
              }}
            >
              <Radio name={n} defaultChecked>
                Standard, 3 to 5 days
              </Radio>
              <Radio name={n}>Express, next day</Radio>
              <Radio name={n}>Pick up in store</Radio>
            </div>
          )}
        </Apart>
      ),
    },
    {
      title: 'One option unavailable',
      render: () => (
        <Apart>
          {n => (
            <div style={{ display: 'flex', gap: 16 }}>
              <Radio name={n} color="link" defaultChecked>
                Window
              </Radio>
              <Radio name={n} color="link">
                Aisle
              </Radio>
              <Radio name={n} color="link" disabled>
                Exit row
              </Radio>
            </div>
          )}
        </Apart>
      ),
    },
  ],
  docs: {
    summary: 'Picks one option when all of them should stay in view.',
    anatomy: [
      [
        'check',
        'The ring, and the dot inside it when the radio is checked. It is at least 24 px wide.',
      ],
      ['label', 'The `children` property. The whole label is clickable.'],
    ],
    usage: [
      'Radios in one group share a name in code, so checking one clears the others. In a design, check exactly one.',
      'For a question above the group and help text below it, use Radios.',
      'For options that need a description or a price, use RadioCard.',
    ],
    dos: [
      'Start with the most common option checked.',
      'Keep each label to a few words that stand on their own.',
    ],
    donts: [
      "Don't use a single radio. Use Checkbox or Switch for one yes or no choice.",
      "Don't use radios for more than about six options. Use Select.",
    ],
    states: [
      'checked shows the dot, in the `color`.',
      'focused is the keyboard focus ring. It is not a prop.',
      'disabled is the `disabled` prop. It dims the ring and the label.',
    ],
    a11y: [
      'The label text is part of the radio, so a click on it checks the radio.',
      'The arrow keys move between the radios of a group, and Tab reaches the group once.',
      'The ring is at least 24 px wide, the smallest target WCAG 2.2 allows.',
    ],
    props: ['color', 'size', 'disabled', 'children'],
  },
});
