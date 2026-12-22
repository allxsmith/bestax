import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { z } from 'zod';
import { Form } from '../Form';
import { FormCheckboxCard } from '../FormCheckboxCard';
import { useForm } from '../useForm';
import { describeBoundControl } from './boundControl';

describeBoundControl({
  title: 'FormCheckboxCard',
  render: ({ label, ...props }) => (
    <FormCheckboxCard name="field" title={label as string} {...props} />
  ),
  empty: false,
  sample: true,
  changed: false,
  change: (user, control) => user.click(control),
  shown: control => (control as HTMLInputElement).checked,
  className: 'checkbox-card',
  styled: control => control.closest('label')!,
});

describe('FormCheckboxCard', () => {
  const schema = z.object({
    backups: z.boolean().refine(on => on, 'This plan needs backups'),
  });

  function Probe(props: { title?: string; 'aria-describedby'?: string }) {
    const form = useForm({ schema, defaultValues: { backups: false } });
    return (
      <Form form={form} onSubmit={() => {}}>
        <FormCheckboxCard
          name="backups"
          control={form.control}
          description="Kept for 30 days"
          {...props}
        />
        <p id="note">Billed monthly</p>
        <button type="submit">Order</button>
      </Form>
    );
  }
  const order = (user: ReturnType<typeof userEvent.setup>) =>
    user.click(screen.getByRole('button', { name: 'Order' }));

  it("reads the error after the card's description", async () => {
    const user = userEvent.setup();
    render(<Probe title="Daily backups" />);
    const card = screen.getByRole('checkbox', { name: 'Daily backups' });
    expect(card).toHaveAccessibleDescription('Kept for 30 days');
    await order(user);
    expect(card).toHaveAccessibleDescription(
      'Kept for 30 days This plan needs backups'
    );
    expect(card).toHaveFocus();
  });

  it("doesn't read the description twice on a card with no title", async () => {
    const user = userEvent.setup();
    render(<Probe />);
    const card = screen.getByRole('checkbox', { name: 'Kept for 30 days' });
    expect(card).not.toHaveAttribute('aria-describedby');
    await order(user);
    expect(card).toHaveAccessibleDescription('This plan needs backups');
  });

  it("keeps the caller's own aria-describedby, as CheckboxCard does", async () => {
    const user = userEvent.setup();
    render(<Probe title="Daily backups" aria-describedby="note" />);
    const card = screen.getByRole('checkbox', { name: 'Daily backups' });
    expect(card).toHaveAccessibleDescription('Billed monthly');
    await order(user);
    expect(card).toHaveAccessibleDescription(
      'Billed monthly This plan needs backups'
    );
  });
});
