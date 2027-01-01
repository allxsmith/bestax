import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Checkbox, CheckboxCard, Checkboxes } from '@allxsmith/bestax-bulma';
import { z } from 'zod';
import { Form } from '../Form';
import { useForm } from '../useForm';
import { describeBoundControl } from './boundControl';

const boxes = (group: HTMLElement) =>
  within(group).getAllByRole<HTMLInputElement>('checkbox');

describeBoundControl({
  title: 'Checkboxes',
  render: props => (
    <Checkboxes {...props}>
      <Checkbox value="news">News</Checkbox>
      <Checkbox value="offers">Offers</Checkbox>
    </Checkboxes>
  ),
  empty: [],
  sample: ['news'],
  changed: ['news', 'offers'],
  change: (user, group) => user.click(boxes(group)[1]),
  onChange: 'value',
  control: label => screen.getByRole('group', { name: label }),
  shown: group =>
    boxes(group)
      .filter(box => box.checked)
      .map(box => box.value),
  named: group => boxes(group)[0],
  isDisabled: group => boxes(group).forEach(box => expect(box).toBeDisabled()),
  focus: group => boxes(group)[1].focus(),
  isFocused: group => expect(boxes(group)[0]).toHaveFocus(),
  className: 'checkboxes',
  invalid: null,
  // The group takes no color, so its message is what turns red.
  styled: group =>
    document.getElementById(group.getAttribute('aria-describedby') ?? '') ??
    group,
});

describe('Checkboxes', () => {
  const schema = z.object({
    extras: z.array(z.string()).min(1, 'Pick at least one'),
  });

  function Probe({
    onSubmit,
    ...props
  }: {
    onSubmit?: (values: unknown) => void;
    as?: 'fieldset';
  }) {
    const form = useForm({ schema, defaultValues: { extras: [] } });
    return (
      <Form form={form} onSubmit={values => onSubmit?.(values)}>
        <Checkboxes bind={form.field('extras')} label="Extras" {...props}>
          <CheckboxCard value="backups" title="Backups" />
          <CheckboxCard value="domain" title="Domain" />
        </Checkboxes>
        <button type="submit">Order</button>
      </Form>
    );
  }

  it("holds CheckboxCards' values, in the order they were checked", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Probe onSubmit={onSubmit} />);
    await user.click(screen.getByRole('checkbox', { name: 'Domain' }));
    await user.click(screen.getByRole('checkbox', { name: 'Backups' }));
    await user.click(screen.getByRole('button', { name: 'Order' }));
    expect(onSubmit).toHaveBeenCalledWith({ extras: ['domain', 'backups'] });
  });

  it('takes the error and focus as a fieldset too', async () => {
    const user = userEvent.setup();
    render(<Probe as="fieldset" />);
    await user.click(screen.getByRole('button', { name: 'Order' }));
    const group = screen.getByRole('group', { name: 'Extras' });
    expect(group.tagName).toBe('FIELDSET');
    expect(group).toHaveAccessibleDescription('Pick at least one');
    expect(screen.getByRole('checkbox', { name: 'Backups' })).toHaveFocus();
  });

  it("doesn't color the group's text while there is an error", async () => {
    const user = userEvent.setup();
    render(<Probe />);
    await user.click(screen.getByRole('button', { name: 'Order' }));
    expect(screen.getByRole('group', { name: 'Extras' })).not.toHaveClass(
      'has-text-danger'
    );
  });
});
