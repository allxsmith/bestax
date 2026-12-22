import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { Form } from '../Form';
import { FormDropzone, type FormDropzoneProps } from '../FormDropzone';
import { useForm } from '../useForm';
import { describeBoundControl } from './boundControl';

const cv = new File(['cv'], 'cv.pdf', { type: 'application/pdf' });
const letter = new File(['letter'], 'letter.pdf', { type: 'application/pdf' });
const names = (value: unknown) =>
  ((value ?? []) as File[]).map(file => file.name);
const zone = (input: HTMLElement) =>
  input.parentElement!.parentElement as HTMLElement;

describeBoundControl({
  title: 'FormDropzone',
  render: props => <FormDropzone name="field" multiple {...props} />,
  empty: [],
  sample: [cv],
  changed: [cv, letter],
  change: (user, control) => user.upload(control, letter),
  shown: input =>
    Array.from(
      zone(input).parentElement!.querySelectorAll('[class$="dropzone-name"]')
    ).map(name => name.textContent),
  display: names,
  // Its change handler is `onFilesChange`, tested below.
  className: 'file',
  styled: zone,
});

describe('FormDropzone', () => {
  const schema = z.object({
    files: z.array(z.file()).min(1, 'Choose a file'),
  });
  let form!: UseFormReturn<z.input<typeof schema>>;

  function Probe(props: Partial<FormDropzoneProps>) {
    const made = useForm({ schema, defaultValues: { files: [] } });
    form = made;
    return (
      <Form form={made} onSubmit={() => {}}>
        <FormDropzone
          label="Files"
          multiple
          accept=".pdf"
          {...props}
          name="files"
        />
        <button type="submit">Send</button>
      </Form>
    );
  }
  const input = () => screen.getByLabelText('Files');

  it('holds what the list keeps, through onFilesChange', async () => {
    const user = userEvent.setup({ applyAccept: false });
    const onFilesChange = vi.fn();
    const onChange = vi.fn();
    render(<Probe onFilesChange={onFilesChange} onChange={onChange} />);
    await user.upload(input(), [cv, letter]);
    expect(form.getValues('files')).toEqual([cv, letter]);
    expect(onFilesChange).toHaveBeenLastCalledWith([cv, letter]);
    expect(onChange.mock.lastCall![0].target).toBe(input());

    // A refused file never reaches the form.
    await user.upload(input(), new File(['x'], 'photo.png'));
    expect(form.getValues('files')).toEqual([cv, letter]);
    expect(input()).toHaveAccessibleDescription('photo.png: only PDF files');

    await user.click(screen.getByRole('button', { name: 'Remove cv.pdf' }));
    expect(form.getValues('files')).toEqual([letter]);
    act(() => form.reset());
    expect(screen.queryByText('letter.pdf')).not.toBeInTheDocument();
  });

  it('shows its error, and focuses the input on a failed submit', async () => {
    const user = userEvent.setup();
    render(<Probe />);
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(input()).toHaveFocus();
    expect(input()).toHaveAccessibleDescription('Choose a file');
  });

  it('keeps its default files on reset(values), not on a native reset', async () => {
    let made!: UseFormReturn<{ title: string; files: File[] }>;
    function Mixed() {
      made = useForm({ defaultValues: { title: '', files: [cv] } });
      return (
        <Form form={made} onSubmit={() => {}}>
          <input {...made.register('title')} />
          <FormDropzone name="files" label="Files" multiple />
          <button type="reset">Start over</button>
        </Form>
      );
    }
    render(<Mixed />);
    // Dropzone empties its list a task after a native reset.
    const settle = () =>
      act(() => new Promise<void>(resolve => setTimeout(resolve, 10)));
    act(() => made.reset({ title: '', files: [cv] }));
    await settle();
    expect(made.getValues('files')).toEqual([cv]);
    // The registered input makes this one reset the `<form>` too.
    act(() => made.reset());
    await settle();
    expect(made.getValues('files')).toEqual([]);

    act(() => made.reset({ title: '', files: [cv] }));
    act(() => screen.getByRole('button', { name: 'Start over' }).click());
    await settle();
    expect(made.getValues('files')).toEqual([]);
  });
});
