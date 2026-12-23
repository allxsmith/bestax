import type React from 'react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { z } from 'zod';
import { Form } from '../Form';
import { FormColorInput } from '../FormColorInput';
import { FormColorPicker } from '../FormColorPicker';
import { FormTaginput } from '../FormTaginput';
import { useForm } from '../useForm';

// These call `onBlur` once, as focus leaves the whole control, so a form
// that validates on blur waits until the user is done with one.
describe.each([
  ['FormColorInput', () => <FormColorInput name="field" label="Field" />, ''],
  ['FormColorPicker', () => <FormColorPicker name="field" label="Field" />, ''],
  [
    'FormTaginput',
    () => <FormTaginput name="field" label="Field" />,
    ['red', 'blue'],
  ],
] as [string, () => React.ReactElement, unknown][])(
  '%s in a form that validates on blur',
  (_title, control, value) => {
    it('checks as focus leaves, not as it moves between the parts', async () => {
      function Probe() {
        const form = useForm({
          schema: z.object({
            field: z.unknown().refine(() => false, 'Try again'),
          }),
          defaultValues: { field: value },
          mode: 'onBlur',
        });
        return (
          <Form form={form} onSubmit={() => {}}>
            <div data-testid="control">{control()}</div>
            <button type="button">After</button>
          </Form>
        );
      }
      render(<Probe />);
      const parts = Array.from(
        screen
          .getByTestId('control')
          .querySelectorAll<HTMLElement>(
            'button, input:not([type="hidden"]), [tabindex="0"]'
          )
      );
      expect(parts.length).toBeGreaterThan(1);
      for (const part of parts) act(() => part.focus());
      // Validation is async, so give an early one time to show its error.
      await act(() => new Promise(resolve => setTimeout(resolve, 20)));
      expect(screen.queryByText('Try again')).not.toBeInTheDocument();
      act(() => screen.getByRole('button', { name: 'After' }).focus());
      expect(await screen.findByText('Try again')).toBeInTheDocument();
    });
  }
);

it('FormColorInput checks the color just typed on blur, not the one before it', async () => {
  const user = userEvent.setup();
  function Probe() {
    const form = useForm({
      schema: z.object({ accent: z.string().min(1, 'Pick a color') }),
      defaultValues: { accent: '' },
      mode: 'onBlur',
    });
    return (
      <Form form={form} onSubmit={() => {}}>
        <FormColorInput
          name="accent"
          control={form.control}
          label="Accent"
          format="hex"
        />
        <output>{form.watch('accent')}</output>
        <button type="button">After</button>
      </Form>
    );
  }
  render(<Probe />);
  await user.type(screen.getByLabelText('Accent'), '#00ff00');
  act(() => screen.getByRole('button', { name: 'After' }).focus());
  expect(await screen.findByText('#00ff00')).toBeInTheDocument();
  await act(() => new Promise(resolve => setTimeout(resolve, 20)));
  expect(screen.queryByText('Pick a color')).not.toBeInTheDocument();
});
