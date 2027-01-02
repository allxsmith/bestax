import { CheckboxCard, Checkboxes, Strong } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS } from 'kit';
/** What comes after the description, in one box. */
const extra = (el: Element) => {
  const b = el.querySelector('.checkbox-card-body');
  if (!b) return null;
  const old = b.querySelector(':scope > [data-kit-name="children"]');
  if (old) return old;
  const ks = [...b.childNodes].filter(
    n =>
      !(n as Element).matches?.(
        '.checkbox-card-title, .checkbox-card-description'
      )
  );
  if (!ks.some(k => k.textContent?.trim())) return null;
  const d = document.createElement('div');
  d.dataset.kitName = 'children';
  (ks[0] as ChildNode).before(d);
  d.append(...ks);
  return d;
};
export default kit({
  name: 'CheckboxCard',
  group: 'Form',
  sets: [
    {
      name: 'Form/CheckboxCard',
      of: CheckboxCard,
      at: '.checkbox-card',
      description:
        'A checkbox drawn as a card, with a title and a description. The whole card is clickable.',
      axes: {
        color: ['default', ...COLORS],
        state: ['default', 'hovered', 'focused', 'disabled'],
        checked: ['false', 'true', 'indeterminate'],
      },
      cols: 'state',
      width: 300,
      render: v => (
        <CheckboxCard
          color={val(v.color)}
          disabled={v.state === 'disabled'}
          defaultChecked={v.checked === 'true'}
          indeterminate={v.checked === 'indeterminate' || undefined}
          title="Gift wrap"
          description="Recycled paper, and a card with your note."
        >
          <div data-kit-name="children">
            <Strong>$4</Strong>
          </div>
        </CheckboxCard>
      ),
      force: v =>
        v.state === 'focused'
          ? { input: ['focus', 'focus-visible'] }
          : v.state === 'hovered'
            ? { ':root': ['hover'] }
            : undefined,
      text: {
        title: '.checkbox-card-title',
        description: '.checkbox-card-description',
      },
      show: {
        hasIndicator: '.checkbox-card-check',
        hasDescription: '.checkbox-card-description',
        hasChildren: { sel: extra, def: false },
      },
      slots: { children: extra },
      toVariant: (p, el) => ({
        checked: String(
          p.indeterminate
            ? 'indeterminate'
            : !!el.querySelector('input')?.checked
        ),
        state: el.querySelector('input')?.disabled ? 'disabled' : 'default',
      }),
    },
  ],
  examples: [
    {
      title: 'Add-ons',
      note: 'In a Checkboxes group the cards share the row and wrap when it gets narrow.',
      width: 640,
      render: () => (
        <Checkboxes label="Add-ons" name="extras" defaultValue={['backups']}>
          <CheckboxCard
            value="backups"
            title="Daily backups"
            description="Kept for 30 days."
          />
          <CheckboxCard
            value="domain"
            title="Custom domain"
            description="Bring your own."
          />
          <CheckboxCard
            value="support"
            title="Priority support"
            description="Answers within the hour."
          />
        </Checkboxes>
      ),
    },
    {
      title: 'One choice with more to read',
      render: () => (
        <CheckboxCard
          title="I accept the terms"
          description="You can leave at any time."
        />
      ),
    },
    {
      title: 'With a price, and one that is not available',
      render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <CheckboxCard
            color="success"
            defaultChecked
            title="Gift wrap"
            description="In brown paper, with a ribbon."
          >
            <Strong>$4.00</Strong>
          </CheckboxCard>
          <CheckboxCard
            disabled
            title="Handwritten card"
            description="Not available for orders sent today."
          />
        </div>
      ),
    },
  ],
  docs: {
    summary:
      'Turns one option on or off, or picks several, when each option needs more than a few words.',
    anatomy: [
      [
        'card',
        'The whole box. It is clickable, and its edge takes the `color` and gets thicker when it is checked.',
      ],
      [
        'indicator',
        'The checkbox at the start. Turn it off with `hasIndicator`.',
      ],
      ['title', 'The name of the option.'],
      ['description', 'A line or two about it.'],
      ['children', 'A slot for anything else, such as a price.'],
    ],
    usage: [
      'Put the cards in a Checkboxes group, side by side or stacked, all the same width.',
      'To add something below the description, turn on `hasChildren` and fill the `children` slot.',
      'For a short label with no description, use Checkbox.',
      'For help text or an error below one card, put it in a Field.',
    ],
    dos: [
      'Keep titles short and write the descriptions the same way, so people can compare them.',
    ],
    donts: [
      "Don't put a button inside a card. The whole card is already clickable.",
      "Don't hide the indicator when the options look like plain cards on the page.",
    ],
    states: [
      'checked colors the edge and the indicator.',
      'indeterminate shows a dash, for a card that stands for several options of which some are checked.',
      'hovered darkens the edge of a card that is not checked. focused is the keyboard focus ring. Neither is a prop.',
      'disabled is the `disabled` prop. It dims the card.',
    ],
    a11y: [
      'It is a real checkbox. The title is its name, and the description is read after it.',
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
      'indeterminate',
      'message',
      'messageColor',
    ],
  },
});
