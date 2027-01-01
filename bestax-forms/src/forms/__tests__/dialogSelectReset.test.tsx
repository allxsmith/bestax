import React, { StrictMode } from 'react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { FieldValues, UseFormReturn } from 'react-hook-form';
import { Cascader, TreeSelect } from '@allxsmith/bestax-bulma';
import { bindField, Form, useForm } from '../../index';

const data = [
  { value: 'photos', label: 'Photos' },
  { value: 'music', label: 'Music' },
];

type Slot = {
  onChange: (value: unknown) => void;
  ref: React.Ref<HTMLInputElement>;
};
const controls: [string, unknown, unknown, (slot: Slot) => React.ReactNode][] =
  [
    [
      'TreeSelect',
      'photos',
      'music',
      slot => (
        <TreeSelect
          bind={bindField('folder')}
          label="Folder"
          data={data}
          {...slot}
        />
      ),
    ],
    [
      'TreeSelect with checkboxes',
      ['photos'],
      ['photos', 'music'],
      slot => (
        <TreeSelect
          bind={bindField('folder')}
          label="Folder"
          data={data}
          selectionMode="checkbox"
          {...slot}
        />
      ),
    ],
    [
      'Cascader',
      'photos',
      'music',
      slot => (
        <Cascader
          bind={bindField('folder')}
          label="Folder"
          data={data}
          {...slot}
        />
      ),
    ],
  ];

/** Past the task in which the control answers a reset. */
const settle = () => act(() => new Promise(done => setTimeout(done, 20)));

describe.each(controls)('%s and a form reset', (_name, held, next, control) => {
  const setup = () => {
    const onChange = vi.fn();
    const ref = React.createRef<HTMLInputElement>();
    let form!: UseFormReturn<FieldValues>;
    function Demo() {
      form = useForm<FieldValues>({
        defaultValues: { note: '', folder: held },
      });
      return (
        <>
          <Form form={form} onSubmit={() => {}}>
            {/* A native field: React Hook Form's reset() then resets the <form>. */}
            <input aria-label="Note" {...form.register('note')} />
            {control({ onChange, ref })}
            <button type="reset">Reset</button>
          </Form>
          <form aria-label="Other">
            <button type="reset">Reset the other</button>
          </form>
        </>
      );
    }
    render(
      <StrictMode>
        <Demo />
      </StrictMode>
    );
    return { form: () => form, onChange, ref };
  };

  it("keeps the default that the form's reset() puts back", async () => {
    const { form, onChange, ref } = setup();
    act(() => form().reset());
    await settle();
    expect(form().getValues('folder')).toEqual(held);
    expect(form().formState.isDirty).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
    expect(ref.current).toBe(screen.getByRole('combobox', { name: 'Folder' }));
  });

  it('keeps the default when a reset button calls reset() too', async () => {
    const { form, onChange } = setup();
    act(() => {
      // What the button's onClick does, then what the browser does.
      form().reset();
      screen
        .getByRole<HTMLButtonElement>('button', { name: 'Reset' })
        .form!.reset();
    });
    await settle();
    expect(form().getValues('folder')).toEqual(held);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('goes back to the default on a reset button, and takes the next pick', async () => {
    const user = userEvent.setup();
    const { form, onChange } = setup();
    const pick = async () => {
      await user.click(screen.getByRole('combobox', { name: 'Folder' }));
      await user.click(await screen.findByText('Music'));
      expect(form().getValues('folder')).toEqual(next);
    };
    await pick();
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    await settle();
    expect(form().getValues('folder')).toEqual(held);

    await user.click(screen.getByRole('button', { name: 'Reset the other' }));
    await pick();
    expect(onChange).toHaveBeenCalledTimes(2);
  });
});
