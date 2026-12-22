// On the day daylight saving time starts, an hour of the clock doesn't
// exist, and a `Date` set to a time inside it lands an hour later. The suite
// runs in whatever time zone the machine is in, so this stands in for that
// day: `setTimeOfDay` moves the two o'clock hour to three on 8 March 2026,
// the way a US time zone's own clock does.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TimeGrid } from '../TimeGrid';

vi.mock('../_pickerInternals/dateUtils', async importOriginal => {
  const actual =
    await importOriginal<typeof import('../_pickerInternals/dateUtils')>();
  return {
    ...actual,
    setTimeOfDay: (...args: Parameters<typeof actual.setTimeOfDay>) => {
      const date = actual.setTimeOfDay(...args);
      if (
        date.getMonth() === 2 &&
        date.getDate() === 8 &&
        date.getHours() === 2
      ) {
        date.setHours(3);
      }
      return date;
    },
  };
});

const texts = () => screen.getAllByRole('radio').map(node => node.textContent);
const disabledTexts = () =>
  screen
    .getAllByRole('radio')
    .filter(node => (node as HTMLButtonElement).disabled)
    .map(node => node.textContent);

const springForward = new Date(2026, 2, 8, 1, 0);

it('writes each slot from its own time, and disables the ones the clocks skip', () => {
  render(<TimeGrid min="01:00" max="03:30" step={30} value={springForward} />);
  expect(texts()).toEqual([
    '01:00',
    '01:30',
    '02:00',
    '02:30',
    '03:00',
    '03:30',
  ]);
  expect(disabledTexts()).toEqual(['02:00', '02:30']);
});

it('writes a format from the slot’s own time too', () => {
  render(
    <TimeGrid
      min="02:00"
      max="03:00"
      step={30}
      format="h:mm a"
      value={springForward}
    />
  );
  expect(texts()).toEqual(['2:00 am', '2:30 am', '3:00 am']);
});

it('picks the slot that was clicked, not one an hour on', async () => {
  const onChange = vi.fn();
  render(
    <TimeGrid
      min="01:00"
      max="03:30"
      step={30}
      defaultValue={springForward}
      onChange={onChange}
    />
  );
  await userEvent.click(screen.getByRole('radio', { name: '02:30' }));
  expect(onChange).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('radio', { name: '03:30' }));
  expect(onChange).toHaveBeenCalledWith(new Date(2026, 2, 8, 3, 30));
});

it('leaves every slot alone on another day', () => {
  render(
    <TimeGrid
      min="01:00"
      max="03:30"
      step={30}
      value={new Date(2026, 2, 9, 1, 0)}
    />
  );
  expect(disabledTexts()).toEqual([]);
});
