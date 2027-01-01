import { ColorPicker } from '@allxsmith/bestax-bulma';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from '../useForm';
import { Form } from '../Form';
import { describeBoundControl } from './boundControl';

const hidden = (group: HTMLElement) =>
  group.querySelector<HTMLInputElement>('input[type="hidden"]')!;

describeBoundControl({
  title: 'ColorPicker',
  // ColorPicker takes no `color`: an error's red is on its message only, so
  // the message stands in for the control in the lines about classes.
  render: props => <ColorPicker format="hex" message="Help" {...props} />,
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
  invalid: group => within(group).getByRole('textbox'),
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

describe('ColorPicker', () => {
  it('takes black for an answer when the form holds no color', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const onChangeEnd = vi.fn();
    function Probe() {
      const form = useForm({ defaultValues: { accent: '' } });
      return (
        <Form form={form} onSubmit={onSubmit}>
          <ColorPicker
            bind={form.field('accent', { rules: { required: 'Pick a color' } })}
            label="Accent"
            format="hex"
            swatches={['#000000', '#ff0000']}
            onChangeEnd={onChangeEnd}
          />
          <button type="submit">Save</button>
        </Form>
      );
    }
    render(<Probe />);
    await user.type(
      within(screen.getByRole('group', { name: 'Accent' })).getByRole(
        'textbox'
      ),
      '{Backspace}0{Enter}'
    );
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onChangeEnd).toHaveBeenCalledWith('#000000');
    expect(onSubmit.mock.calls[0]?.[0]).toEqual({ accent: '#000000' });
  });

  it("calls the caller's onChange once for a first pick, before onChangeEnd", async () => {
    const user = userEvent.setup();
    const calls: string[] = [];
    function Probe() {
      const form = useForm({ defaultValues: { accent: '' } });
      return (
        <Form form={form} onSubmit={() => {}}>
          <ColorPicker
            bind={form.field('accent')}
            label="Accent"
            format="hex"
            onChange={color => calls.push(`change ${color}`)}
            onChangeEnd={color =>
              calls.push(`end ${color}, form ${form.getValues('accent')}`)
            }
          />
        </Form>
      );
    }
    render(<Probe />);
    const text = within(
      screen.getByRole('group', { name: 'Accent' })
    ).getByRole('textbox');
    await user.clear(text);
    await user.type(text, '#ff0000{Enter}');
    expect(calls).toEqual(['change #ff0000', 'end #ff0000, form #ff0000']);
  });

  it("keeps the error's color off the picker, which would color its text", async () => {
    const user = userEvent.setup();
    function Probe() {
      const form = useForm({ defaultValues: { accent: '' } });
      return (
        <Form form={form} onSubmit={() => {}}>
          <ColorPicker
            bind={form.field('accent', { rules: { required: 'Pick a color' } })}
            label="Accent"
          />
          <button type="submit">Send</button>
        </Form>
      );
    }
    const { container } = render(<Probe />);
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(screen.getByText('Pick a color')).toHaveClass('is-danger');
    expect(container.querySelector('.has-text-danger')).toBeNull();
  });
});
