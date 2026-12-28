import { File, type FileProps } from '@allxsmith/bestax-bulma';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { Form } from '../Form';
import { useForm } from '../useForm';
import { describeBoundControl } from './boundControl';

const cv = new globalThis.File(['cv'], 'cv.pdf', { type: 'application/pdf' });
const letter = new globalThis.File(['letter'], 'letter.pdf', {
  type: 'application/pdf',
});
const held = (input: HTMLElement) =>
  Array.from((input as HTMLInputElement).files ?? []);

describeBoundControl({
  title: 'File',
  render: props => <File {...props} />,
  // A file input can't be given files, so it can't show a value the form
  // starts with: `[]` stands in for one, and a missing value for the empty
  // one the suite's `required` rule refuses.
  empty: null,
  sample: [],
  changed: [cv],
  change: (user, control) => user.upload(control, cv),
  shown: held,
  display: value => value ?? [],
  // Its `onChange` is the DOM event, tested below.
  className: 'file',
  styled: input => input.parentElement!.parentElement!,
});

describe('File', () => {
  const schema = z.object({
    files: z.array(z.file().max(4, 'Too big')).min(1, 'Choose a file'),
  });
  type Values = z.input<typeof schema>;
  let form!: UseFormReturn<Values>;

  function Probe({
    onSubmit,
    children,
    ...props
  }: Partial<FileProps> & {
    onSubmit?: (values: unknown) => void;
    children?: ReactNode;
  }) {
    const made = useForm({ schema, defaultValues: { files: [] } });
    form = made;
    return (
      <Form form={made} onSubmit={values => onSubmit?.(values)}>
        <File label="Files" hasName {...props} bind={made.field('files')} />
        <button type="submit">Send</button>
        {children}
      </Form>
    );
  }
  const input = () => screen.getByLabelText('Files');

  it('holds an array of the picked files, one file or several', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const onChange = vi.fn();
    render(<Probe multiple onSubmit={onSubmit} onChange={onChange} />);
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(input()).toHaveAccessibleDescription('Choose a file');
    expect(input()).toHaveFocus();

    await user.upload(input(), cv);
    expect(form.getValues('files')).toEqual([cv]);
    // The caller gets the input's event, as on File.
    expect(onChange.mock.lastCall![0].target).toBe(input());

    const same = input();
    await user.upload(input(), [cv, letter]);
    expect(form.getValues('files')[1]).toBe(letter);
    expect(screen.getByText('2 files')).toBeInTheDocument();
    // A pick keeps the input it was made in.
    expect(input()).toBe(same);

    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(input()).toHaveAccessibleDescription('Too big');
    expect(onSubmit).not.toHaveBeenCalled();
    await user.upload(input(), cv);
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(onSubmit).toHaveBeenCalledWith({ files: [cv] });
  });

  it.each([
    ['reset', () => form.reset()],
    ['setValue with no files', () => form.setValue('files', [])],
    ['setValue with other files', () => form.setValue('files', [letter])],
  ])('is emptied by %s, and takes a pick again', async (_name, change) => {
    const user = userEvent.setup();
    render(<Probe />);
    await user.upload(input(), cv);
    expect(screen.getByText('cv.pdf')).toBeInTheDocument();
    act(change);
    expect(held(input())).toEqual([]);
    expect(screen.queryByText('cv.pdf')).not.toBeInTheDocument();

    await user.upload(input(), cv);
    expect(form.getValues('files')).toEqual([cv]);
    expect(screen.getByText('cv.pdf')).toBeInTheDocument();
    // The new input is the one a failed submit focuses.
    act(() => form.setFocus('files'));
    expect(input()).toHaveFocus();
  });

  it('is emptied by a reset button, along with the field', async () => {
    const user = userEvent.setup();
    render(
      <Probe>
        <button type="reset">Start over</button>
      </Probe>
    );
    await user.upload(input(), cv);
    await user.click(screen.getByRole('button', { name: 'Start over' }));
    // Form resets its values a task after the browser resets the `<form>`.
    await act(() => new Promise<void>(resolve => setTimeout(resolve)));
    expect(form.getValues('files')).toEqual([]);
    expect(held(input())).toEqual([]);
    expect(screen.queryByText('cv.pdf')).not.toBeInTheDocument();
  });
});
