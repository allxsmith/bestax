import { Radios, Radio, Field } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
/** One box round the radios, with the group's own layout, so the slot is that box. */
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
  name: 'Radios',
  group: 'Form',
  sets: [
    {
      name: 'Form/Radios',
      code: () => ({ name: undefined, defaultValue: undefined }),
      of: Radios,
      at: '.radios:not([data-kit-name])',
      root: h => h.querySelector('.radios'),
      description:
        'A group of radios that share one answer. The slot takes Radio or RadioCard.',
      axes: { disabled: ['false', 'true'] },
      width: 320,
      render: v => (
        <Radios
          aria-label="Size"
          name={'r' + v.disabled}
          disabled={v.disabled === 'true'}
          defaultValue="a"
        >
          <Radio value="a">Small</Radio>
          <Radio value="b">Medium</Radio>
          <Radio value="c">Large</Radio>
        </Radios>
      ),
      slots: { children: held },
    },
  ],
  examples: [
    {
      title: 'With a question and help',
      render: () => (
        <Radios
          label="How should we send it?"
          defaultValue="mail"
          message="You can change this until it ships."
        >
          <Radio value="mail">Mail</Radio>
          <Radio value="courier">Courier</Radio>
          <Radio value="store">Pick up</Radio>
        </Radios>
      ),
    },
    {
      title: 'With an error',
      render: () => (
        <Radios
          label="Do you eat meat?"
          message="Pick one so we can plan the menu."
          messageColor="danger"
        >
          <Radio value="yes">Yes</Radio>
          <Radio value="no">No</Radio>
        </Radios>
      ),
    },
    {
      title: 'Beside its label',
      width: 640,
      render: () => (
        <div style={{ width: 624 }}>
          <Field horizontal label="Plan">
            <Field>
              <div style={{ paddingTop: 6 }}>
                <Radios defaultValue="month" style={{ paddingTop: 0 }}>
                  <Radio value="month">Monthly</Radio>
                  <Radio value="year">Yearly</Radio>
                </Radios>
              </div>
            </Field>
          </Field>
        </div>
      ),
    },
  ],
  docs: {
    summary: 'Groups the radios that answer one question.',
    anatomy: [
      [
        'children',
        'The slot for the radios. They sit in a row and wrap when there is no room left.',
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
      'Duplicate a radio in the slot to add an option, and check exactly one.',
    ],
    dos: [
      'Ask the question in the label.',
      'Put the options in an order people expect.',
    ],
    donts: [
      "Don't mix radios and checkboxes in one group.",
      "Don't use it for more than about six options. Use Select.",
    ],
    states: [
      'disabled turns off every radio in the group.',
      'For an error, set `messageColor` to danger on the Field around it.',
    ],
    a11y: [
      'The label names the whole group, so each option makes sense on its own.',
      'Tab reaches the group once. The arrow keys move between the radios and pick.',
      'With `messageColor="danger"` and a message, the group is marked invalid for screen readers.',
    ],
    props: [
      'label',
      'name',
      'value',
      'disabled',
      'children',
      'as',
      'Radios.Radio.color',
      'Radios.Radio.size',
    ],
  },
});
