import type React from 'react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { z } from 'zod';
import { Form } from '../Form';
import { FormDateInput } from '../FormDateInput';
import { FormDateRangeInput } from '../FormDateRangeInput';
import { FormDateTimeInput } from '../FormDateTimeInput';
import { FormMultiDateInput } from '../FormMultiDateInput';
import { FormTimeInput } from '../FormTimeInput';
import { FormTimeRangeInput } from '../FormTimeRangeInput';
import { useForm } from '../useForm';

type Props = { name: string; label: string; inline?: boolean };

// The pickers call `onBlur` once, as focus leaves the whole control, so a
// form that validates on blur waits until the user is done with one.
describe.each([
  ['FormDateInput', FormDateInput],
  ['FormTimeInput', FormTimeInput],
  ['FormDateTimeInput', FormDateTimeInput],
  ['FormDateRangeInput', FormDateRangeInput],
  ['FormTimeRangeInput', FormTimeRangeInput],
  ['FormMultiDateInput', FormMultiDateInput],
] as [string, React.ComponentType<Props>][])(
  '%s in a form that validates on blur',
  (title, Control) => {
    const when = title.includes('Range')
      ? z.tuple([z.date('Pick one'), z.date('Pick one')], 'Pick one')
      : title.includes('Multi')
        ? z.array(z.date(), 'Pick one').min(1, 'Pick one')
        : z.date('Pick one');

    function Probe({ inline }: { inline?: boolean }) {
      const schema = z.object({ when });
      const form = useForm({ schema, mode: 'onBlur' });
      return (
        <Form form={form} onSubmit={() => {}}>
          <Control name="when" label="When" inline={inline} />
          <button type="button">After</button>
          <output>{form.formState.touchedFields.when ? 'touched' : ''}</output>
        </Form>
      );
    }
    const after = () => screen.getByRole('button', { name: 'After' });

    it('checks as focus leaves, not as the popover opens', async () => {
      const user = userEvent.setup();
      render(<Probe />);
      const input = screen.getAllByRole('combobox')[0];
      await user.click(input);
      const dialog = await screen.findByRole('dialog');
      act(() => within(dialog).getAllByRole('button')[0].focus());
      // Validation is async, so give an early one time to show its error.
      await act(() => new Promise(resolve => setTimeout(resolve, 20)));
      expect(screen.queryByText('Pick one')).not.toBeInTheDocument();
      expect(screen.getByRole('status')).toBeEmptyDOMElement();
      act(() => after().focus());
      await waitFor(() =>
        expect(screen.getByText('Pick one')).toBeInTheDocument()
      );
      expect(screen.getByRole('status')).toHaveTextContent('touched');
    });

    it('checks an inline one as focus leaves it', async () => {
      render(<Probe inline />);
      const group = screen.getByRole('group', { name: 'When' });
      const parts = group.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [tabindex="0"]'
      );
      act(() => parts[0].focus());
      act(() => parts[1].focus());
      // Validation is async, so give an early one time to show its error.
      await act(() => new Promise(resolve => setTimeout(resolve, 20)));
      expect(screen.queryByText('Pick one')).not.toBeInTheDocument();
      act(() => after().focus());
      expect(await screen.findByText('Pick one')).toBeInTheDocument();
    });
  }
);
