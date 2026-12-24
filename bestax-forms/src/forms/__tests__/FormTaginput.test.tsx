import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { Form } from '../Form';
import { FormTaginput } from '../FormTaginput';
import { useForm } from '../useForm';
import { describeBoundControl } from './boundControl';

const root = (input: HTMLElement) =>
  input.closest<HTMLElement>('.taginput, .bx-taginput')!;
const hidden = (input: HTMLElement) =>
  Array.from(root(input).querySelectorAll<HTMLInputElement>('[type="hidden"]'));

describeBoundControl({
  title: 'FormTaginput',
  render: props => <FormTaginput name="field" {...props} />,
  empty: [],
  sample: ['red'],
  changed: ['red', 'blue'],
  change: (user, control) => user.type(control, 'blue{Enter}'),
  shown: input => hidden(input).map(tag => tag.value),
  named: input => hidden(input)[0],
  styled: root,
  onChange: 'value',
  className: 'taginput',
});

describe('FormTaginput', () => {
  const schema = z.object({
    tags: z
      .array(z.string().max(5, 'Keep each tag to five letters'))
      .min(1, 'Add a tag'),
  });
  type Values = z.input<typeof schema>;
  let form!: UseFormReturn<Values>;

  function Probe() {
    const made = useForm({ schema, defaultValues: { tags: ['red'] } });
    form = made;
    return (
      <Form form={made} onSubmit={() => {}}>
        <FormTaginput name="tags" control={made.control} label="Tags" />
        <button type="submit">Save</button>
      </Form>
    );
  }

  it("shows one tag's error on the control, after a submit and from setError with a trigger", async () => {
    const user = userEvent.setup();
    render(<Probe />);
    const input = screen.getByLabelText('Tags');
    await user.type(input, 'magenta{Enter}');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Keep each tag to five letters');
    expect(input).toHaveFocus();
    // Removing the tag at fault clears it.
    await user.keyboard('{Backspace}');
    expect(form.getValues('tags')).toEqual(['red']);
    expect(input).not.toHaveAttribute('aria-invalid');

    act(() => form.setValue('tags', ['red', 'magenta']));
    await act(() => form.trigger('tags'));
    expect(input).toHaveAccessibleDescription('Keep each tag to five letters');
  });

  it("shows the list's own error", async () => {
    const user = userEvent.setup();
    render(<Probe />);
    const input = screen.getByLabelText('Tags');
    await user.type(input, '{Backspace}');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(input).toHaveAccessibleDescription('Add a tag');
  });

  it('holds the objects createTag makes', async () => {
    const user = userEvent.setup();
    let held: unknown;
    function People() {
      const made = useForm<{ people: { value: string; label: string }[] }>({
        defaultValues: { people: [] },
      });
      held = made.watch('people');
      return (
        <Form form={made} onSubmit={() => {}}>
          <FormTaginput
            name="people"
            control={made.control}
            label="People"
            createTag={text => ({ value: text.toLowerCase(), label: text })}
          />
        </Form>
      );
    }
    render(<People />);
    await user.type(screen.getByLabelText('People'), 'Ada{Enter}');
    expect(held).toEqual([{ value: 'ada', label: 'Ada' }]);
  });
});
