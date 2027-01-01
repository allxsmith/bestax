import { Input, Numberinput } from '@allxsmith/bestax-bulma';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { z } from 'zod';
import { bindField, Form, useForm } from '../../index';

describe('bindField', () => {
  it('finds the form around it', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const City = () => <Input label="City" bind={bindField('address.city')} />;
    function Probe() {
      const form = useForm({ defaultValues: { address: { city: 'Cork' } } });
      return (
        <Form form={form} onSubmit={values => onSubmit(values)}>
          <City />
          <button type="submit">Save</button>
        </Form>
      );
    }
    render(<Probe />);
    const city = screen.getByRole('textbox', { name: 'City' });
    expect(city).toHaveValue('Cork');
    await user.type(city, 'y');
    await user.click(screen.getByRole('button'));
    expect(onSubmit).toHaveBeenCalledWith({ address: { city: 'Corky' } });
  });

  it('binds outside a Form through the control it is given', async () => {
    const user = userEvent.setup();
    function Probe() {
      const form = useForm({ defaultValues: { filter: '' } });
      return (
        <>
          <Input
            label="Filter"
            bind={bindField('filter', { control: form.control })}
          />
          <output>{form.watch('filter')}</output>
        </>
      );
    }
    render(<Probe />);
    await user.type(screen.getByRole('textbox'), 'ab');
    expect(screen.getByRole('status')).toHaveTextContent('ab');
  });

  it('marks the control for an error with no message, and keeps its help', async () => {
    const user = userEvent.setup();
    function Probe() {
      const form = useForm({ defaultValues: { code: '' } });
      return (
        <Form form={form} onSubmit={() => {}}>
          <Input
            label="Code"
            message="On the back of the card"
            bind={form.field('code', { rules: { required: true } })}
          />
          <button type="submit">Save</button>
        </Form>
      );
    }
    render(<Probe />);
    await user.click(screen.getByRole('button'));
    const code = screen.getByRole('textbox');
    expect(code).toBeInvalid();
    expect(code).toHaveClass('is-danger');
    expect(code).toHaveAccessibleDescription('On the back of the card');
  });

  it('renders the control that changed, and not the form or its other fields', async () => {
    const user = userEvent.setup();
    const host = vi.fn();
    function Probe() {
      host();
      const form = useForm({ defaultValues: { name: '', age: 1 } });
      return (
        <Form form={form} onSubmit={() => {}}>
          <Input label="Name" bind={form.field('name')} />
          <Numberinput label="Age" bind={form.field('age')} />
        </Form>
      );
    }
    render(<Probe />);
    const before = host.mock.calls.length;
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Ada');
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Ada');
    expect(host).toHaveBeenCalledTimes(before);
  });

  it('takes a field a schema coerces on any control', async () => {
    // Its input is `unknown` to zod, so there's no type to hold a control to.
    const schema = z.object({ boxes: z.coerce.number(), bags: z.number() });
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    function Probe() {
      const form = useForm({ schema, defaultValues: { boxes: '', bags: 1 } });
      return (
        <Form form={form} onSubmit={values => onSubmit(values)}>
          <Input label="Boxes" bind={form.field('boxes')} />
          <Numberinput label="Bags" bind={form.field('bags')} />
          {/* @ts-expect-error: `bags` holds a number, not a string */}
          <Input label="Bags as text" bind={form.field('bags')} />
          <button type="submit">Save</button>
        </Form>
      );
    }
    render(<Probe />);
    await user.type(screen.getByRole('textbox', { name: 'Boxes' }), '4');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledWith({ boxes: 4, bags: 1 });
  });
});
