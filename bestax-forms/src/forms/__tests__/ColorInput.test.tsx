import { ColorInput } from '@allxsmith/bestax-bulma';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { z } from 'zod';
import { Form } from '../Form';
import { useForm } from '../useForm';
import { describeBoundControl } from './boundControl';

describeBoundControl({
  title: 'ColorInput',
  render: props => <ColorInput format="hex" {...props} />,
  empty: '',
  sample: '#ff0000',
  changed: '#00ff00',
  change: async (user, control) => {
    await user.clear(control);
    await user.type(control, '#00ff00{Enter}');
  },
  onChange: 'value',
  className: 'input',
});

describe('ColorInput', () => {
  it('hands the schema the color in the format it was given', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const schema = z.object({
      accent: z.string().regex(/^#[0-9a-f]{6}$/, 'Pick a color'),
    });
    function Probe() {
      const form = useForm({ schema, defaultValues: { accent: '' } });
      return (
        <Form form={form} onSubmit={values => onSubmit(values)}>
          <ColorInput bind={form.field('accent')} label="Accent" format="hex" />
          <button type="submit">Save</button>
        </Form>
      );
    }
    render(<Probe />);
    const input = screen.getByLabelText('Accent');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(input).toHaveAccessibleDescription('Pick a color');
    await user.type(input, 'rgb(0, 0, 255){Enter}');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledWith({ accent: '#0000ff' });
  });
});
