import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { Form } from '../Form';
import { FormTreeSelect } from '../FormTreeSelect';
import { useForm } from '../useForm';
import { describeBoundControl } from './boundControl';

const data = [
  {
    value: 'docs',
    label: 'Documents',
    children: [
      { value: 'bills', label: 'Bills' },
      { value: 'taxes', label: 'Taxes' },
    ],
  },
  { value: 'photos', label: 'Photos' },
];
const labels: Record<string, string> = { docs: 'Documents', photos: 'Photos' };

/** The open panel is named by the label too, so the field is found by its role. */
const field = (label: string) => screen.getByRole('combobox', { name: label });
const hidden = (control: HTMLElement) =>
  control
    .closest('form, body')!
    .querySelector('input[type="hidden"][name="field"]')!;

describeBoundControl({
  title: 'FormTreeSelect',
  render: props => <FormTreeSelect name="field" data={data} {...props} />,
  empty: null,
  sample: 'docs',
  changed: 'photos',
  change: async (user, control) => {
    await user.click(control);
    await user.click(screen.getByRole('treeitem', { name: 'Photos' }));
  },
  onChange: 'value',
  control: field,
  display: value => (value ? labels[value as string] : ''),
  named: hidden,
  className: 'input',
});

describe('FormTreeSelect', () => {
  const single = z.object({
    folder: z.string('Pick a folder').nullable(),
  });

  it('is touched once focus leaves it, not as the panel opens', async () => {
    const user = userEvent.setup();
    let form!: UseFormReturn<{ folder: string | null }>;
    function Probe() {
      const made = useForm<{ folder: string | null }>({
        defaultValues: { folder: null },
      });
      form = made;
      return (
        <Form form={made} onSubmit={() => {}}>
          <FormTreeSelect name="folder" label="Folder" data={data} />
        </Form>
      );
    }
    render(<Probe />);
    await user.click(field('Folder'));
    expect(screen.getByRole('dialog')).toContainElement(
      document.activeElement as HTMLElement
    );
    expect(form.getFieldState('folder').isTouched).toBe(false);
    await user.keyboard('{Escape}');
    await user.tab();
    expect(form.getFieldState('folder').isTouched).toBe(true);
  });

  it('holds null once it is cleared', async () => {
    const user = userEvent.setup();
    let form!: UseFormReturn<z.input<typeof single>, unknown, unknown>;
    function Probe() {
      const made = useForm({
        schema: single,
        defaultValues: { folder: 'photos' },
      });
      form = made;
      return (
        <Form form={made} onSubmit={() => {}}>
          <FormTreeSelect
            name="folder"
            control={made.control}
            label="Folder"
            data={data}
            clearable
          />
        </Form>
      );
    }
    render(<Probe />);
    expect(field('Folder')).toHaveValue('Photos');
    await user.click(screen.getByRole('button', { name: /clear/i }));
    expect(form.getValues('folder')).toBeNull();
    expect(field('Folder')).toHaveValue('');
  });

  it.each(['checkbox', 'checkbox-independent'] as const)(
    'holds an array with selectionMode="%s"',
    async selectionMode => {
      const user = userEvent.setup();
      const schema = z.object({
        folders: z.array(z.string()).min(1, 'Pick at least one'),
      });
      const onSubmit = vi.fn();
      function Probe({ held }: { held: string[] | null }) {
        const made = useForm({
          schema,
          defaultValues: { folders: held as string[] },
        });
        return (
          <Form form={made} onSubmit={values => onSubmit(values)}>
            <FormTreeSelect
              name="folders"
              control={made.control}
              label="Folders"
              data={data}
              selectionMode={selectionMode}
              checkedStrategy="parent"
            />
            <button type="submit">Save</button>
          </Form>
        );
      }
      // `null` shows as nothing checked, as `[]` does.
      const { unmount } = render(<Probe held={null} />);
      expect(field('Folders')).toHaveValue('');
      unmount();

      render(<Probe held={[]} />);
      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(field('Folders')).toHaveAttribute('aria-invalid', 'true');
      expect(field('Folders')).toHaveAccessibleDescription('Pick at least one');
      expect(field('Folders')).toHaveFocus();

      await user.click(field('Folders'));
      await user.click(screen.getByRole('treeitem', { name: 'Documents' }));
      await user.click(screen.getByRole('treeitem', { name: 'Photos' }));
      await user.keyboard('{Escape}');
      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(onSubmit).toHaveBeenCalledWith({ folders: ['docs', 'photos'] });
    }
  );
});
