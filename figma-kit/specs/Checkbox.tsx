import { Checkbox } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS } from 'kit';
export default kit({
  name: 'Checkbox',
  group: 'Form',
  sets: [
    {
      name: 'Form/Checkbox',
      of: Checkbox,
      axes: {
        color: ['default', ...COLORS],
        size: ['normal', 'small', 'medium', 'large'],
        state: ['default', 'focused', 'disabled'],
        checked: ['false', 'true', 'indeterminate'],
      },
      render: v => (
        <Checkbox
          color={val(v.color)}
          size={v.size as 'normal'}
          disabled={v.state === 'disabled'}
          defaultChecked={v.checked === 'true'}
          indeterminate={v.checked === 'indeterminate' || undefined}
        >
          Remember me
        </Checkbox>
      ),
      force: v =>
        v.state === 'focused'
          ? { input: ['focus', 'focus-visible'] }
          : undefined,
      // a group or a fieldset can set both, so they are read from the box itself
      toVariant: (_, el) => {
        const i = el.querySelector('input');
        return {
          size: (f =>
            f < 14 ? 'small' : f < 18 ? 'normal' : f < 22 ? 'medium' : 'large')(
            parseFloat(getComputedStyle(el).fontSize)
          ),
          checked: i?.indeterminate ? 'indeterminate' : String(!!i?.checked),
          state: i?.disabled ? 'disabled' : 'default',
        };
      },
      text: {
        children: el =>
          [...el.querySelectorAll('*')].find(
            e => !e.children.length && e.textContent?.trim()
          ) ?? el,
      },
    },
  ],
  examples: [
    {
      title: 'Choices',
      render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Checkbox defaultChecked>Email me updates</Checkbox>
          <Checkbox>Share usage data</Checkbox>
        </div>
      ),
    },
    {
      title: 'Select all',
      note: 'The box on top shows the mixed state while only some are picked.',
      render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Checkbox indeterminate>All projects</Checkbox>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              paddingLeft: 24,
            }}
          >
            <Checkbox defaultChecked>Apollo</Checkbox>
            <Checkbox>Borealis</Checkbox>
          </div>
        </div>
      ),
    },
  ],
  docs: {
    summary: 'Turns one choice on or off, or picks several from a list.',
    anatomy: [
      ['box', 'The square that holds the check mark or the dash.'],
      ['label', 'The `children` property. Clicking it changes the box too.'],
    ],
    usage: [
      'Use Checkboxes to lay out a group, and CheckboxCard when each choice needs a description.',
      '`checked` covers `checked` and `indeterminate` from code.',
    ],
    dos: [
      'Write the label so that checking it means yes.',
      'Stack three or more choices in a column.',
    ],
    donts: [
      "Don't use it when only one answer is allowed. Use Radios.",
      "Don't use it for a setting that applies at once. Use Switch.",
    ],
    states: [
      'focused shows when someone reaches the box with the keyboard.',
      'disabled is the `disabled` prop, and keeps the check mark readable.',
    ],
    a11y: [
      'The label is part of the control, so the whole line takes a click.',
      'The box takes at least 24 by 24 pixels, whatever its size.',
      'The mixed state is read out as mixed.',
    ],
  },
});
