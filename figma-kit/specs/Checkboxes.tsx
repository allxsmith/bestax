import { Checkboxes, Checkbox, Field } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
/** One box round the checkboxes, with the group's own layout, so the slot is that box. */
const held = (el: Element) => {
  const old = el.querySelector(':scope > [data-kit-name="children"]');
  if (old) return old;
  const ks = [...el.children];
  if (!ks.length) return null;
  const d = document.createElement('div');
  d.dataset.kitName = 'children';
  d.className = el.className;
  d.style.cssText = 'flex:1 1 100%;min-width:0;padding:0';
  ks[0].before(d);
  d.append(...ks);
  return d;
};
export default kit({
  name: 'Checkboxes',
  group: 'Form',
  sets: [
    {
      name: 'Form/Checkboxes',
      code: () => ({ name: undefined, defaultValue: undefined }),
      of: Checkboxes,
      at: '.checkboxes:not([data-kit-name])',
      root: h => h.querySelector('.checkboxes'),
      description:
        'A group of checkboxes that answer one question. The slot takes Checkbox or CheckboxCard.',
      axes: { disabled: ['false', 'true'] },
      width: 320,
      render: v => (
        <Checkboxes
          aria-label="Contact me by"
          name={'c' + v.disabled}
          disabled={v.disabled === 'true'}
          defaultValue={['a']}
        >
          <Checkbox value="a">Email</Checkbox>
          <Checkbox value="b">Phone</Checkbox>
          <Checkbox value="c">Post</Checkbox>
        </Checkboxes>
      ),
      slots: { children: held },
    },
  ],
  examples: [
    {
      title: 'With a question and help',
      render: () => (
        <Checkboxes
          label="What should we send you?"
          name="topics"
          defaultValue={['news', 'events']}
          message="Pick as many as you like."
        >
          <Checkbox value="news">News</Checkbox>
          <Checkbox value="events">Events</Checkbox>
          <Checkbox value="offers">Offers</Checkbox>
        </Checkboxes>
      ),
    },
    {
      title: 'With an error',
      render: () => (
        <Checkboxes
          label="Days you can work"
          name="days"
          message="Pick at least two days."
          messageColor="danger"
        >
          <Checkbox value="sat">Saturday</Checkbox>
          <Checkbox value="sun">Sunday</Checkbox>
        </Checkboxes>
      ),
    },
    {
      title: 'Beside its label',
      width: 640,
      render: () => (
        <div style={{ width: 624 }}>
          <Field horizontal label="Show">
            <Field>
              <div style={{ paddingTop: 6 }}>
                <Checkboxes
                  style={{ paddingTop: 0 }}
                  name="show"
                  defaultValue={['open']}
                >
                  <Checkbox value="open">Open</Checkbox>
                  <Checkbox value="done">Done</Checkbox>
                  <Checkbox value="archived">Archived</Checkbox>
                </Checkboxes>
              </div>
            </Field>
          </Field>
        </div>
      ),
    },
  ],
  docs: {
    summary:
      'Groups the checkboxes that answer one question, where any number can be checked.',
    anatomy: [
      [
        'children',
        'The slot for the checkboxes. They sit in a row and wrap when there is no room left.',
      ],
      [
        'label and message',
        'The question above and the help below come from Field.',
      ],
    ],
    usage: [
      'Put the group in a Field to give it a question and help text. In code these are its own `label` and `message` props.',
      'To stack long options, set the slot to vertical.',
      'In a horizontal Field, leave 6 px above the group, so its first line meets the label.',
      'For a box that checks all the others, put one Checkbox above the group and use its indeterminate variant when only some are checked.',
    ],
    dos: [
      'Ask the question in the label.',
      'Say in the help text when there is a least or a most.',
    ],
    donts: [
      "Don't use checkboxes when only one answer is allowed. Use Radios.",
    ],
    states: [
      'disabled turns off every checkbox in the group.',
      'For an error, set `messageColor` to danger on the Field around it.',
    ],
    a11y: [
      'The label names the whole group.',
      'Tab moves through the boxes one by one, and Space checks the one with focus.',
      'A group of checkboxes cannot be marked invalid for screen readers, so the message has to say what is wrong.',
    ],
    props: [
      'label',
      'name',
      'value',
      'disabled',
      'children',
      'as',
      'Checkboxes.Checkbox.color',
      'Checkboxes.Checkbox.size',
      'Checkboxes.Checkbox.indeterminate',
    ],
  },
});
