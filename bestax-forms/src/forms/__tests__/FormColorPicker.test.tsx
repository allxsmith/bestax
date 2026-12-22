import { within } from '@testing-library/react';
import { FormColorPicker } from '../FormColorPicker';
import { describeBoundControl } from './boundControl';

const hidden = (group: HTMLElement) =>
  group.querySelector<HTMLInputElement>('input[type="hidden"]')!;

describeBoundControl({
  title: 'FormColorPicker',
  // ColorPicker takes no `color`: an error's red is on its message only, so
  // the message stands in for the control in the lines about classes.
  render: props => (
    <FormColorPicker name="field" format="hex" message="Help" {...props} />
  ),
  className: 'help',
  styled: group =>
    group.ownerDocument.getElementById(
      group.getAttribute('aria-describedby')!
    )!,
  // It has no empty value: with none in the form it shows black.
  empty: null,
  sample: '#ff0000',
  changed: '#00ff00',
  change: async (user, group) => {
    const text = within(group).getByRole('textbox');
    await user.clear(text);
    await user.type(text, '#00ff00{Enter}');
  },
  shown: group => hidden(group).value,
  display: value => value ?? '#000000',
  named: hidden,
  isDisabled: group => {
    for (const part of group.querySelectorAll('input')) {
      expect(part).toBeDisabled();
    }
  },
  focus: group => within(group).getByRole('textbox').focus(),
  isFocused: group =>
    expect(group).toContainElement(document.activeElement as HTMLElement),
  onChange: 'value',
});
