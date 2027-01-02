import { useId } from 'react';
import { RadioCard, Radios, Strong } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS } from 'kit';
/** What comes after the description, in one box. */
const extra = (el: Element) => {
  const b = el.querySelector('.radio-card-body');
  if (!b) return null;
  const old = b.querySelector(':scope > [data-kit-name="children"]');
  if (old) return old;
  const ks = [...b.childNodes].filter(
    n => !(n as Element).matches?.('.radio-card-title, .radio-card-description')
  );
  if (!ks.some(k => k.textContent?.trim())) return null;
  const d = document.createElement('div');
  d.dataset.kitName = 'children';
  (ks[0] as ChildNode).before(d);
  d.append(...ks);
  return d;
};
/** The light and the dark picture of an example share one page, so each needs a name of its own. */
const Apart = ({ children }: { children: (name: string) => React.ReactNode }) =>
  children(useId());
export default kit({
  name: 'RadioCard',
  group: 'Form',
  sets: [
    {
      name: 'Form/RadioCard',
      code: () => ({ name: undefined }),
      of: RadioCard,
      at: '.radio-card',
      description:
        'A radio drawn as a card, with a title and a description. The whole card is clickable.',
      axes: {
        color: ['default', ...COLORS],
        state: ['default', 'hovered', 'focused', 'disabled'],
        checked: ['false', 'true'],
      },
      cols: 'state',
      width: 300,
      render: v => (
        <RadioCard
          name={Object.values(v).join('-')}
          color={val(v.color)}
          disabled={v.state === 'disabled'}
          defaultChecked={v.checked === 'true'}
          title="Express"
          description="Arrives the next working day."
        >
          <div data-kit-name="children">
            <Strong>$12</Strong>
          </div>
        </RadioCard>
      ),
      force: v =>
        v.state === 'focused'
          ? { input: ['focus', 'focus-visible'] }
          : v.state === 'hovered'
            ? { ':root': ['hover'] }
            : undefined,
      text: {
        title: '.radio-card-title',
        description: '.radio-card-description',
      },
      show: {
        hasIndicator: '.radio-card-check',
        hasDescription: '.radio-card-description',
        hasChildren: { sel: extra, def: false },
      },
      slots: { children: extra },
      toVariant: (p, el) => ({
        checked: String(!!el.querySelector('input')?.checked),
        state: el.querySelector('input')?.disabled ? 'disabled' : 'default',
      }),
    },
  ],
  examples: [
    {
      title: 'Plans',
      note: 'In a Radios group the cards share the row and wrap when it gets narrow.',
      width: 640,
      render: () => (
        <Radios label="Plan" defaultValue="team">
          <RadioCard
            value="solo"
            title="Solo"
            description="One person, three projects."
          >
            <Strong>$0</Strong>
          </RadioCard>
          <RadioCard value="team" title="Team" description="Up to ten people.">
            <Strong>$24 a month</Strong>
          </RadioCard>
          <RadioCard
            value="studio"
            title="Studio"
            description="No limits on people."
          >
            <Strong>$80 a month</Strong>
          </RadioCard>
        </Radios>
      ),
    },
    {
      title: 'Stacked',
      render: () => (
        <Apart>
          {n => (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <RadioCard
                name={n}
                defaultChecked
                title="Standard"
                description="3 to 5 days, free."
              />
              <RadioCard
                name={n}
                title="Express"
                description="Next day, $12."
              />
              <RadioCard
                name={n}
                disabled
                title="Same day"
                description="Not in your area yet."
              />
            </div>
          )}
        </Apart>
      ),
    },
  ],
  docs: {
    summary:
      'Picks one option when each of them needs a description, a price or a picture.',
    anatomy: [
      [
        'card',
        'The whole box. It is clickable, and its edge takes the `color` and gets thicker when it is checked.',
      ],
      [
        'indicator',
        'The ring and dot at the start. Turn it off with `hasIndicator`.',
      ],
      ['title', 'The name of the option.'],
      ['description', 'A line or two about it.'],
      ['children', 'A slot for anything else, such as a price.'],
    ],
    usage: [
      'Put the cards in a Radios group, side by side or stacked, all the same width.',
      'To add something below the description, turn on `hasChildren` and fill the `children` slot.',
      'For a short label with no description, use Radio.',
    ],
    dos: [
      'Keep titles short and write the descriptions the same way, so people can compare them.',
      'Check the most common option to start with.',
    ],
    donts: [
      "Don't put a button inside a card. The whole card is already clickable.",
      "Don't hide the indicator when the options look like plain cards on the page.",
    ],
    states: [
      'checked colors the edge and the indicator.',
      'hovered darkens the edge of a card that is not checked. focused is the keyboard focus ring. Neither is a prop.',
      'disabled is the `disabled` prop. It dims the card.',
    ],
    a11y: [
      'It is a real radio. The title is its name, and the description is read after it.',
      'What you put in `children` is not read when the card takes focus, so nothing important should be only there.',
      'Checked shows as a thicker edge as well as a color.',
    ],
    props: [
      'title',
      'description',
      'children',
      'hasIndicator',
      'color',
      'disabled',
    ],
  },
});
