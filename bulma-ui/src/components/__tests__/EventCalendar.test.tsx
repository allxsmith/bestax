import React, { createRef, useState } from 'react';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import {
  EventCalendar,
  type EventCalendarEvent,
  type EventCalendarEventState,
  type EventCalendarHeaderParts,
  type EventCalendarProps,
  type EventCalendarView,
} from '../EventCalendar';
import { ConfigProvider } from '../../helpers/Config';
import { LocaleProvider } from '../../helpers/LocaleProvider';
import { resetDevWarnings } from '../../helpers/devWarnings';

/** A day of October 2026 at a time. The 20th is a Tuesday. */
const at = (day: number, hours = 0, minutes = 0) =>
  new Date(2026, 9, day, hours, minutes);
const OCT_20 = at(20);

const standup: EventCalendarEvent = {
  id: 'standup',
  title: 'Standup',
  start: at(20, 9),
  end: at(20, 9, 30),
};
const offsite: EventCalendarEvent = {
  id: 'offsite',
  title: 'Offsite',
  start: at(21),
  end: at(23),
  allDay: true,
  color: 'success',
};
const deploy: EventCalendarEvent = {
  id: 'deploy',
  title: 'Deploy',
  start: at(22, 22),
  end: at(23, 2),
  color: 'danger',
};

type Props = EventCalendarProps<EventCalendarEvent>;

const setup = (props: Partial<Props> = {}) =>
  render(
    <EventCalendar
      locale="en-US"
      defaultDate={OCT_20}
      events={[standup, offsite, deploy]}
      onEventClick={() => {}}
      {...props}
    />
  );

const title = (container: HTMLElement) =>
  container.querySelector('.event-calendar-title')!.textContent;
const dayCell = (name: RegExp | string) =>
  screen.getByRole('gridcell', { name });
const eventButton = (name: RegExp | string) =>
  screen.getByRole('button', { name });
const press = (element: Element, key: string, init: object = {}) =>
  fireEvent.keyDown(element, { key, ...init });
const focused = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[data-focused="true"]')!;

describe('EventCalendar', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    resetDevWarnings();
  });

  describe('root', () => {
    it('renders the header and the month view by default', () => {
      const { container } = setup();
      const root = container.firstElementChild!;
      expect(root).toHaveClass('event-calendar', 'is-month');
      expect(root).not.toHaveAttribute('role');
      expect(title(container)).toBe('October 2026');
      expect(screen.getByRole('grid', { name: 'October 2026' })).toBe(
        container.querySelector('.event-calendar-month')
      );
    });

    it('is a group once it has a name', () => {
      const { container, rerender } = setup({ 'aria-label': 'Team schedule' });
      expect(screen.getByRole('group', { name: 'Team schedule' })).toBe(
        container.firstElementChild
      );
      rerender(
        <>
          <h2 id="heading">Rooms</h2>
          <EventCalendar defaultDate={OCT_20} aria-labelledby="heading" />
        </>
      );
      expect(screen.getByRole('group', { name: 'Rooms' })).toBeInTheDocument();
    });

    it('forwards its ref, its attributes, its class and the helper props', () => {
      // A callback ref is set once, not again each time the calendar draws.
      const callback = vi.fn();
      const drawn = render(
        <EventCalendar
          ref={callback}
          locale="en-US"
          defaultDate={OCT_20}
          events={[]}
        />
      );
      fireEvent.click(eventButton('Next month'));
      fireEvent.click(eventButton('Next month'));
      expect(callback.mock.calls).toEqual([[drawn.container.firstChild]]);
      drawn.unmount();
      const ref = createRef<HTMLDivElement>();
      const { container } = setup({
        ref,
        id: 'schedule',
        className: 'mine',
        m: '4',
        textColor: 'primary',
        bgColor: 'light',
        'data-testid': 'calendar',
      } as Partial<Props>);
      const root = container.firstElementChild!;
      expect(ref.current).toBe(root);
      expect(root).toHaveAttribute('id', 'schedule');
      expect(root).toHaveAttribute('data-testid', 'calendar');
      expect(root).toHaveClass(
        'mine',
        'm-4',
        'has-text-primary',
        'has-background-light'
      );
    });

    it('takes a function ref too', () => {
      const ref = vi.fn();
      const { container, unmount } = setup({ ref } as Partial<Props>);
      expect(ref).toHaveBeenCalledWith(container.firstElementChild);
      unmount();
    });

    it('renders with no props at all, on today', () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(2026, 10, 18, 12));
      const { container } = render(<EventCalendar locale="en-US" />);
      expect(title(container)).toBe('November 2026');
      expect(container.querySelectorAll('[data-event]')).toHaveLength(0);
    });

    it.each(['month', 'week', 'day'] as const)(
      'prefixes every class under a ConfigProvider classPrefix, in the %s view',
      view => {
        const { container } = render(
          <ConfigProvider classPrefix="bestax-">
            <EventCalendar
              locale="en-US"
              defaultDate={at(21)}
              defaultView={view}
              color="link"
              loading
              maxEventsPerDay={1}
              events={[
                standup,
                offsite,
                deploy,
                { ...standup, id: 'b', start: at(21, 9), end: at(21, 10) },
                { ...standup, id: 'c', start: at(21, 9), end: at(21, 10) },
              ]}
              onEventClick={() => {}}
              onSlotClick={() => {}}
            />
          </ConfigProvider>
        );
        const root = container.firstElementChild!;
        expect(root).toHaveClass(
          'bestax-event-calendar',
          `bestax-is-${view}`,
          'bestax-is-link',
          'bestax-is-loading'
        );
        const all = [root, ...Array.from(root.querySelectorAll('*'))];
        const unprefixed = all.flatMap(element =>
          Array.from(element.classList).filter(
            name => !name.startsWith('bestax-')
          )
        );
        expect(unprefixed).toEqual([]);
        expect(root.querySelector('.bestax-event-calendar-event')).not.toBe(
          null
        );
      }
    );
  });

  describe('header', () => {
    it('names the previous and next buttons after the view', () => {
      setup();
      expect(eventButton('Previous month')).toBeInTheDocument();
      expect(eventButton('Next month')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('radio', { name: 'Week' }));
      expect(eventButton('Previous week')).toBeInTheDocument();
      expect(eventButton('Next week')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('radio', { name: 'Day' }));
      expect(eventButton('Previous day')).toBeInTheDocument();
      expect(eventButton('Next day')).toBeInTheDocument();
    });

    it('moves by a month, a week or a day and reports a day in the new period', () => {
      const onDateChange = vi.fn();
      const { container } = setup({ onDateChange });
      fireEvent.click(eventButton('Next month'));
      expect(title(container)).toBe('November 2026');
      expect(onDateChange).toHaveBeenLastCalledWith(new Date(2026, 10, 20));
      fireEvent.click(eventButton('Previous month'));
      fireEvent.click(eventButton('Previous month'));
      expect(title(container)).toBe('September 2026');

      fireEvent.click(screen.getByRole('radio', { name: 'Week' }));
      expect(title(container)).toBe('Sep 20, 2026 – Sep 26, 2026');
      fireEvent.click(eventButton('Next week'));
      expect(title(container)).toBe('Sep 27, 2026 – Oct 3, 2026');
      fireEvent.click(eventButton('Previous week'));
      expect(onDateChange).toHaveBeenLastCalledWith(new Date(2026, 8, 20));

      fireEvent.click(screen.getByRole('radio', { name: 'Day' }));
      expect(title(container)).toBe('Sunday, September 20, 2026');
      fireEvent.click(eventButton('Next day'));
      expect(title(container)).toBe('Monday, September 21, 2026');
      fireEvent.click(eventButton('Previous day'));
      expect(title(container)).toBe('Sunday, September 20, 2026');
    });

    it('goes to today', () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(2026, 10, 18, 15, 30));
      const onDateChange = vi.fn();
      const { container } = setup({ onDateChange });
      fireEvent.click(eventButton('Today'));
      expect(title(container)).toBe('November 2026');
      expect(onDateChange).toHaveBeenCalledWith(new Date(2026, 10, 18));
    });

    it('submits no form it sits in, from any of its buttons', () => {
      const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
      const many = [1, 2, 3, 4].map(n => ({
        id: n,
        title: `Call ${n}`,
        start: at(20, 8 + n),
        end: at(20, 9 + n),
      }));
      const { container } = render(
        <form onSubmit={onSubmit}>
          <EventCalendar
            locale="en-US"
            defaultDate={OCT_20}
            events={many}
            onEventClick={() => {}}
          />
        </form>
      );
      const buttons = Array.from(container.querySelectorAll('button'));
      expect(buttons.map(button => button.type)).toEqual(
        buttons.map(() => 'button')
      );
      fireEvent.click(eventButton('Today'));
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('switches the view and reports it', () => {
      const onViewChange = vi.fn();
      const { container } = setup({ onViewChange });
      const group = screen.getByRole('radiogroup', { name: 'View' });
      expect(within(group).getByRole('radio', { name: 'Month' })).toBeChecked();
      fireEvent.click(within(group).getByRole('radio', { name: 'Week' }));
      expect(onViewChange).toHaveBeenCalledWith('week');
      expect(container.firstElementChild).toHaveClass('is-week');
      expect(container.querySelector('.event-calendar-month')).toBeNull();
    });

    it('announces a new title politely', () => {
      const { container } = setup();
      expect(container.querySelector('.event-calendar-title')).toHaveAttribute(
        'aria-live',
        'polite'
      );
    });

    it('only reports while the date and the view are held', () => {
      const onDateChange = vi.fn();
      const onViewChange = vi.fn();
      const { container } = setup({
        date: OCT_20,
        view: 'month',
        onDateChange,
        onViewChange,
      });
      fireEvent.click(eventButton('Next month'));
      fireEvent.click(screen.getByRole('radio', { name: 'Week' }));
      expect(onDateChange).toHaveBeenCalledWith(new Date(2026, 10, 20));
      expect(onViewChange).toHaveBeenCalledWith('week');
      expect(title(container)).toBe('October 2026');
      expect(container.firstElementChild).toHaveClass('is-month');
    });

    it('follows a held date and view', () => {
      const Held = () => {
        const [view, setView] = useState<EventCalendarView>('month');
        const [date, setDate] = useState(OCT_20);
        return (
          <EventCalendar
            locale="en-US"
            view={view}
            onViewChange={setView}
            date={date}
            onDateChange={setDate}
          />
        );
      };
      const { container } = render(<Held />);
      fireEvent.click(eventButton('Next month'));
      fireEvent.click(screen.getByRole('radio', { name: 'Day' }));
      expect(title(container)).toBe('Friday, November 20, 2026');
    });

    it('reads a view it does not know as the month, and an invalid date as today', () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(2026, 10, 18, 12));
      const { container } = setup({
        view: 'year' as EventCalendarView,
        date: new Date(NaN),
      });
      expect(container.firstElementChild).toHaveClass('is-month');
      expect(title(container)).toBe('November 2026');
    });

    it('builds the header from headerTemplate, with its parts and its actions', () => {
      const seen: EventCalendarHeaderParts[] = [];
      const { container } = setup({
        headerTemplate: parts => {
          seen.push(parts);
          return (
            <>
              <span data-testid="label">{parts.label}</span>
              {parts.title}
              {parts.viewSwitch}
              {parts.previous}
              {parts.next}
              {parts.today}
              <button type="button" onClick={parts.goPrevious}>
                Back
              </button>
              <button type="button" onClick={parts.goNext}>
                On
              </button>
              <button type="button" onClick={parts.goToday}>
                Now
              </button>
              <button type="button" onClick={() => parts.setView('day')}>
                One day
              </button>
            </>
          );
        },
      });
      const header = container.querySelector('.event-calendar-header')!;
      expect(header.firstElementChild).toHaveAttribute('data-testid', 'label');
      // The default header's row of buttons isn't drawn.
      expect(header.querySelector('.event-calendar-nav')).toBeNull();
      expect(screen.getByTestId('label')).toHaveTextContent('October 2026');
      expect(seen[0].view).toBe('month');
      expect(seen[0].date).toEqual(OCT_20);
      fireEvent.click(eventButton('On'));
      expect(title(container)).toBe('November 2026');
      fireEvent.click(eventButton('Back'));
      fireEvent.click(eventButton('Back'));
      expect(title(container)).toBe('September 2026');
      fireEvent.click(eventButton('One day'));
      expect(seen[seen.length - 1].view).toBe('day');
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(2026, 10, 18, 12));
      fireEvent.click(eventButton('Now'));
      expect(title(container)).toBe('Wednesday, November 18, 2026');
    });

    it.each([null, undefined, false])(
      'draws no header when headerTemplate returns %s',
      nothing => {
        const { container } = setup({ headerTemplate: () => nothing });
        expect(container.querySelector('.event-calendar-header')).toBeNull();
        expect(
          screen.getByRole('grid', { name: 'October 2026' })
        ).toBeVisible();
      }
    );

    it('takes its strings from labels, and keeps the default for one left undefined', () => {
      setup({
        defaultView: 'week',
        onSlotClick: () => {},
        labels: {
          today: 'Heute',
          view: 'Ansicht',
          week: 'Woche',
          allDay: 'Ganztägig',
          timeSlots: 'Zeitfenster',
          prevWeek: 'Vorherige Woche',
          month: undefined,
        },
      });
      expect(eventButton('Heute')).toBeInTheDocument();
      expect(eventButton('Vorherige Woche')).toBeInTheDocument();
      expect(eventButton('Next week')).toBeInTheDocument();
      const group = screen.getByRole('radiogroup', { name: 'Ansicht' });
      expect(within(group).getByRole('radio', { name: 'Woche' })).toBeChecked();
      expect(
        within(group).getByRole('radio', { name: 'Month' })
      ).toBeInTheDocument();
      expect(screen.getByText('Ganztägig')).toBeInTheDocument();
      expect(screen.getByRole('grid', { name: 'Zeitfenster' })).toBeVisible();
      expect(
        eventButton(/^Offsite, Wednesday, October 21, 2026 – .*, Ganztägig$/)
      ).toBeInTheDocument();
    });
  });

  describe('onRangeChange', () => {
    it('reports the days on show on mount and each time they change', () => {
      const onRangeChange = vi.fn();
      const { rerender } = setup({ onRangeChange });
      // October 2026's six weeks run from 27 September to 7 November.
      expect(onRangeChange).toHaveBeenCalledTimes(1);
      expect(onRangeChange).toHaveBeenLastCalledWith(
        new Date(2026, 8, 27),
        new Date(2026, 10, 8)
      );
      fireEvent.click(screen.getByRole('radio', { name: 'Week' }));
      expect(onRangeChange).toHaveBeenLastCalledWith(
        new Date(2026, 9, 18),
        new Date(2026, 9, 25)
      );
      fireEvent.click(screen.getByRole('radio', { name: 'Day' }));
      expect(onRangeChange).toHaveBeenLastCalledWith(
        new Date(2026, 9, 20),
        new Date(2026, 9, 21)
      );
      fireEvent.click(eventButton('Next day'));
      expect(onRangeChange).toHaveBeenLastCalledWith(
        new Date(2026, 9, 21),
        new Date(2026, 9, 22)
      );
      expect(onRangeChange).toHaveBeenCalledTimes(4);
      // A render that shows the same days says nothing.
      rerender(
        <EventCalendar
          locale="en-US"
          defaultDate={OCT_20}
          events={[]}
          onRangeChange={onRangeChange}
        />
      );
      expect(onRangeChange).toHaveBeenCalledTimes(4);
    });

    it('reports once under StrictMode, and calls the latest handler', () => {
      const first = vi.fn();
      const second = vi.fn();
      const { rerender } = render(
        <React.StrictMode>
          <EventCalendar defaultDate={OCT_20} onRangeChange={first} />
        </React.StrictMode>
      );
      expect(first).toHaveBeenCalledTimes(1);
      rerender(
        <React.StrictMode>
          <EventCalendar defaultDate={OCT_20} onRangeChange={second} />
        </React.StrictMode>
      );
      fireEvent.click(eventButton('Next month'));
      expect(first).toHaveBeenCalledTimes(1);
      expect(second).toHaveBeenCalledTimes(1);
    });

    it('a date later the same day shows the same days', () => {
      const onRangeChange = vi.fn();
      const { rerender } = setup({ date: at(20, 8), onRangeChange });
      rerender(
        <EventCalendar
          locale="en-US"
          date={at(20, 17)}
          onRangeChange={onRangeChange}
        />
      );
      expect(onRangeChange).toHaveBeenCalledTimes(1);
    });
  });

  describe('month view', () => {
    it('is a grid of six weeks under the weekday names', () => {
      const { container } = setup();
      const grid = screen.getByRole('grid');
      const rows = within(grid).getAllByRole('row');
      expect(rows).toHaveLength(7);
      const headers = within(rows[0]).getAllByRole('columnheader');
      expect(headers.map(header => header.textContent)).toEqual([
        'Sun',
        'Mon',
        'Tue',
        'Wed',
        'Thu',
        'Fri',
        'Sat',
      ]);
      expect(headers[2]).toHaveAttribute('aria-label', 'Tuesday');
      expect(within(grid).getAllByRole('gridcell')).toHaveLength(42);
      expect(
        container.querySelectorAll('.event-calendar-day.is-outside')
      ).toHaveLength(11);
    });

    it('names a day by its date and what is on it', () => {
      setup();
      expect(dayCell('Monday, October 19, 2026')).toBeInTheDocument();
      // A day's name is what's in it, its date and its count first and then
      // each event, so the words on show are all in the name (WCAG 2.5.3).
      const tuesday = dayCell(
        'Tuesday, October 20, 2026, 1 event Standup, Tuesday, October 20, 2026, 09:00 – 09:30'
      );
      expect(tuesday).not.toHaveAttribute('aria-label');
      const number = tuesday.querySelector('.event-calendar-day-number')!;
      expect(number.children).toHaveLength(2);
      expect(number.children[0]).toHaveTextContent('20');
      expect(number.children[0]).toHaveAttribute('aria-hidden', 'true');
      expect(number.children[1]).toHaveClass('event-calendar-sr-only');
      expect(number.children[1]).toHaveTextContent(
        'Tuesday, October 20, 2026, 1 event'
      );
      // The offsite's bar starts on the 21st and is drawn across the 22nd,
      // where the deploy starts: the 22nd names both, the bar out of sight.
      const offsiteName =
        'Offsite, Wednesday, October 21, 2026 – Friday, October 23, 2026, All day';
      const thursday = dayCell(
        `Thursday, October 22, 2026, 2 events ${offsiteName} Deploy, Thursday, October 22, 2026, 22:00 – Friday, October 23, 2026, 02:00`
      );
      expect(within(thursday).queryByRole('button', { name: /^Offsite/ })).toBe(
        null
      );
      expect(
        thursday.querySelector('.event-calendar-lane')!.children
      ).toHaveLength(1);
      expect(thursday.querySelector('.event-calendar-lane > span')).toHaveClass(
        'event-calendar-sr-only'
      );
      // The deploy's bar runs on into the 23rd, with the offsite's.
      expect(
        dayCell(
          `Friday, October 23, 2026, 2 events ${offsiteName} Deploy, Thursday, October 22, 2026, 22:00 – Friday, October 23, 2026, 02:00`
        )
      ).toBeInTheDocument();
      // The offsite and the deploy are both on the 22nd.
      expect(
        dayCell(/^Thursday, October 22, 2026, 2 events /)
      ).toBeInTheDocument();
    });

    it('marks today once the clock says so', () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(at(22, 15));
      const { container } = setup();
      const today = dayCell(/^Thursday, October 22, 2026/);
      expect(today).toHaveClass('is-today');
      expect(today).toHaveAttribute('aria-current', 'date');
      expect(container.querySelectorAll('.is-today')).toHaveLength(1);
      expect(container.querySelectorAll('[aria-current]')).toHaveLength(1);
    });

    it('draws a timed event as a chip with its time, and names it in full', () => {
      setup();
      const chip = eventButton(
        'Standup, Tuesday, October 20, 2026, 09:00 – 09:30'
      );
      expect(chip).toHaveClass('event-calendar-event', 'is-event-chip');
      expect(chip).toHaveAttribute('type', 'button');
      expect(chip).toHaveAttribute('data-span', '1');
      const content = chip.querySelector('.event-calendar-event-content')!;
      expect(content).toHaveAttribute('aria-hidden', 'true');
      expect(content).toHaveTextContent('09:00 Standup');
      expect(dayCell(/^Tuesday, October 20/)).toContainElement(chip);
    });

    it('draws an all-day event as a bar across its days, from the day it starts', () => {
      setup();
      const bar = eventButton(
        'Offsite, Wednesday, October 21, 2026 – Friday, October 23, 2026, All day'
      );
      expect(bar).toHaveClass('is-event-bar', 'is-success');
      expect(bar).toHaveAttribute('data-span', '3');
      expect(bar).not.toHaveClass('is-continued-before', 'is-continued-after');
      expect(bar.querySelector('.event-calendar-event-time')).toBeNull();
      expect(dayCell(/^Wednesday, October 21/)).toContainElement(bar);
      // The days it goes on over keep its lane free.
      const thursday = dayCell(/^Thursday, October 22/);
      const lanes = thursday.querySelectorAll('.event-calendar-lane');
      // Nothing is drawn there: the lane holds the bar's name alone, hidden.
      expect(lanes[0].querySelector('[data-event]')).toBeNull();
      expect(lanes[0].children).toHaveLength(1);
      expect(lanes[0].firstElementChild).toHaveClass('event-calendar-sr-only');
    });

    it('names a one-day all-day event by its day', () => {
      setup({
        events: [
          {
            id: 1,
            title: 'Release',
            start: at(20),
            end: at(20),
            allDay: true,
          },
        ],
      });
      expect(
        eventButton('Release, Tuesday, October 20, 2026, All day')
      ).toHaveAttribute('data-span', '1');
    });

    it('draws a timed event that crosses midnight as a bar with its start time', () => {
      setup();
      const bar = eventButton(
        'Deploy, Thursday, October 22, 2026, 22:00 – Friday, October 23, 2026, 02:00'
      );
      expect(bar).toHaveClass('is-event-bar', 'is-danger');
      expect(bar).toHaveAttribute('data-span', '2');
      expect(bar).toHaveTextContent('22:00 Deploy');
    });

    it('draws an event that crosses a week in a piece for each', () => {
      setup({
        events: [
          {
            id: 'long',
            title: 'Sprint',
            start: at(23, 10),
            end: at(27, 12),
          },
        ],
      });
      const pieces = screen.getAllByRole('button', { name: /^Sprint/ });
      expect(pieces).toHaveLength(2);
      // Friday and Saturday, then Sunday to Tuesday.
      expect(pieces[0]).toHaveAttribute('data-span', '2');
      expect(pieces[0]).toHaveClass('is-continued-after');
      expect(pieces[0]).not.toHaveClass('is-continued-before');
      expect(pieces[0]).toHaveTextContent('10:00 Sprint');
      expect(pieces[1]).toHaveAttribute('data-span', '3');
      expect(pieces[1]).toHaveClass('is-continued-before');
      expect(pieces[1]).not.toHaveClass('is-continued-after');
      // The piece that carries on has no start to show a time for.
      expect(
        pieces[1].querySelector('.event-calendar-event-content')
      ).toHaveTextContent(/^Sprint$/);
    });

    it('draws a long event on the days with room when one of its days is full', () => {
      const allDay = { allDay: true };
      setup({
        events: [
          { id: 1, title: 'One', start: at(19), end: at(20), ...allDay },
          { id: 2, title: 'Two', start: at(19), end: at(20), ...allDay },
          { id: 3, title: 'Three', start: at(19), end: at(20), ...allDay },
          { id: 4, title: 'Late', start: at(20), end: at(23), ...allDay },
        ],
      });
      // Tuesday the 20th is full, so the fourth is behind its button there.
      const tuesday = dayCell(/^Tuesday, October 20, 2026, 4 events /);
      expect(
        within(tuesday).getByRole('button', {
          name: '+1 more, Tuesday, October 20, 2026',
        })
      ).toBeInTheDocument();
      // The three days after it are empty, and draw it, with no button.
      const late = eventButton(/^Late/);
      expect(late).toHaveAttribute('data-span', '3');
      expect(late).toHaveClass('is-continued-before');
      const wednesday = dayCell(/^Wednesday, October 21, 2026, 1 event /);
      expect(wednesday).toContainElement(late);
      for (const name of [/^Wednesday, October 21/, /^Thursday, October 22/]) {
        expect(
          within(dayCell(name)).queryByRole('button', { name: /more/ })
        ).toBeNull();
      }
    });

    it('moves focus into the day view from a "more" button when the app passes the view later', () => {
      const many = [1, 2, 3, 4].map(n => ({
        id: n,
        title: `Call ${n}`,
        start: at(20, 8 + n),
        end: at(20, 9 + n),
      }));
      const Late = () => {
        const [view, setView] = useState<EventCalendarView>('month');
        const [next, setNext] = useState<EventCalendarView>('month');
        return (
          <>
            <EventCalendar
              locale="en-US"
              defaultDate={OCT_20}
              view={view}
              onViewChange={setNext}
              events={many}
              onEventClick={() => {}}
            />
            <button type="button" onClick={() => setView(next)}>
              Apply
            </button>
          </>
        );
      };
      const { container } = render(<Late />);
      const more = screen.getByRole('button', { name: /^\+1 more/ });
      more.focus();
      fireEvent.click(more);
      // Still the month view: the request waits, and focus stays put.
      expect(container.querySelector('.event-calendar-month')).not.toBeNull();
      expect(more).toHaveFocus();
      act(() => {
        fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
      });
      expect(container.querySelector('.event-calendar-time')).toHaveFocus();
    });

    it('moves focus into the day view from a "more" button, to the slot or the view', () => {
      const many = [1, 2, 3, 4].map(n => ({
        id: n,
        title: `Call ${n}`,
        start: at(20, 8 + n),
        end: at(20, 9 + n),
      }));
      const { container, unmount } = setup({ events: many });
      const more = screen.getByRole('button', { name: /^\+1 more/ });
      more.focus();
      fireEvent.click(more);
      // Nothing in the time grid takes focus, so the view does.
      const view = container.querySelector('.event-calendar-time')!;
      expect(view).toHaveAttribute('tabindex', '-1');
      expect(view).toHaveFocus();
      unmount();

      const withSlots = setup({ events: many, onSlotClick: () => {} });
      fireEvent.click(screen.getByRole('button', { name: /^\+1 more/ }));
      const slot = focused(withSlots.container);
      expect(slot).toHaveClass('event-calendar-slot');
      expect(slot).toHaveFocus();
    });

    it('puts what a day has no room for behind a "more" button, which opens the day', () => {
      const onDateChange = vi.fn();
      const onViewChange = vi.fn();
      const many = [1, 2, 3, 4, 5].map(n => ({
        id: n,
        title: `Call ${n}`,
        start: at(20, 8 + n),
        end: at(20, 9 + n),
      }));
      const { container } = setup({
        events: many,
        onDateChange,
        onViewChange,
      });
      const cell = dayCell(/^Tuesday, October 20, 2026, 5 events /);
      expect(
        within(cell).getAllByRole('button', { name: /^Call/ })
      ).toHaveLength(3);
      const more = within(cell).getByRole('button', {
        name: '+2 more, Tuesday, October 20, 2026',
      });
      expect(more).toHaveTextContent(/^\+2 more$/);
      expect(more).toHaveAttribute('type', 'button');
      fireEvent.click(more);
      expect(onDateChange).toHaveBeenCalledWith(OCT_20);
      expect(onViewChange).toHaveBeenCalledWith('day');
      expect(title(container)).toBe('Tuesday, October 20, 2026');
      expect(screen.getAllByRole('button', { name: /^Call/ })).toHaveLength(5);
    });

    it('counts a bar it has no room for on each of its days', () => {
      setup({
        maxEventsPerDay: 1,
        events: [
          { ...offsite, id: 'a' },
          { ...offsite, id: 'b', title: 'Fair' },
        ],
      });
      expect(screen.getAllByRole('button', { name: /^\+1 more/ })).toHaveLength(
        3
      );
      expect(screen.queryByRole('button', { name: /^Fair/ })).toBeNull();
    });

    it.each([
      [0, 0],
      [2.9, 2],
      [-1, 3],
      [NaN, 3],
    ])('with maxEventsPerDay %s a day draws %s events', (max, drawn) => {
      setup({
        maxEventsPerDay: max,
        events: [1, 2, 3, 4].map(n => ({
          id: n,
          title: `Call ${n}`,
          start: at(20, 8 + n),
          end: at(20, 9 + n),
        })),
      });
      expect(screen.queryAllByRole('button', { name: /^Call/ })).toHaveLength(
        drawn
      );
      expect(
        screen.getByRole('button', {
          name: new RegExp(`^\\+${4 - drawn} more`),
        })
      ).toBeInTheDocument();
    });

    it('draws every event with maxEventsPerDay Infinity', () => {
      setup({
        maxEventsPerDay: Infinity,
        events: [1, 2, 3, 4, 5].map(n => ({
          id: n,
          title: `Call ${n}`,
          start: at(20, 8 + n),
          end: at(20, 9 + n),
        })),
      });
      expect(screen.getAllByRole('button', { name: /^Call/ })).toHaveLength(5);
      expect(screen.queryByRole('button', { name: /more/ })).toBeNull();
    });

    it('draws events as text when nothing listens for a click', () => {
      const { container } = setup({ onEventClick: undefined });
      expect(screen.queryByRole('button', { name: /Standup/ })).toBeNull();
      const chip = container.querySelector(
        '.event-calendar-event.is-event-chip'
      )!;
      expect(chip.tagName).toBe('DIV');
      expect(chip).not.toHaveAttribute('tabindex');
      expect(chip).toHaveTextContent(
        'Standup, Tuesday, October 20, 2026, 09:00 – 09:30'
      );
    });

    it('hands a click to onEventClick with the event and the click, and not to the day', () => {
      const targets: Element[] = [];
      const onEventClick = vi.fn(
        (_event: EventCalendarEvent, e: React.MouseEvent<HTMLButtonElement>) =>
          targets.push(e.currentTarget)
      );
      const onSlotClick = vi.fn();
      setup({ onEventClick, onSlotClick });
      const chip = eventButton(/^Standup/);
      fireEvent.click(chip);
      expect(onEventClick).toHaveBeenCalledTimes(1);
      expect(onEventClick.mock.calls[0][0]).toBe(standup);
      expect(targets).toEqual([chip]);
      expect(onSlotClick).not.toHaveBeenCalled();
    });

    it('leaves a click on text events and on "more" to them, not the day\'s slot', () => {
      const onSlotClick = vi.fn();
      const { container } = setup({
        onEventClick: undefined,
        onSlotClick,
        maxEventsPerDay: 0,
      });
      fireEvent.click(
        container.querySelector('.event-calendar-event-title') ??
          container.querySelector('.event-calendar-more')!
      );
      expect(onSlotClick).not.toHaveBeenCalled();
    });

    it('gives an empty day to onSlotClick, from its midnight to the next', () => {
      const onSlotClick = vi.fn();
      const { container } = setup({ onSlotClick });
      const cell = dayCell('Monday, October 19, 2026');
      fireEvent.click(cell);
      expect(onSlotClick).toHaveBeenCalledWith(at(19), at(20));
      expect(focused(container)).toBe(cell);
      // And a click on the day's own number or lanes is the day's too.
      fireEvent.click(cell.querySelector('.event-calendar-day-number span')!);
      expect(onSlotClick).toHaveBeenCalledTimes(2);
    });

    it('does nothing on a day click with no onSlotClick, but moves the tab stop', () => {
      const { container } = setup();
      const cell = dayCell('Monday, October 19, 2026');
      fireEvent.click(cell);
      expect(focused(container)).toBe(cell);
    });

    it("colors the calendar and leaves out a color that is not one of Bulma's", () => {
      const { container, rerender } = setup({
        color: 'warning',
        events: [
          {
            ...standup,
            color: 'red; background: url(x)' as EventCalendarEvent['color'],
          },
        ],
      });
      expect(container.firstElementChild).toHaveClass('is-warning');
      expect(eventButton(/^Standup/).className).toBe(
        'event-calendar-event is-event-chip'
      );
      rerender(
        <EventCalendar
          defaultDate={OCT_20}
          color={'tomato' as Props['color']}
        />
      );
      expect(container.firstElementChild!.className).toBe(
        'event-calendar is-month'
      );
    });

    it('marks the grid busy and the calendar loading', () => {
      const { container, rerender } = setup({ loading: true });
      expect(screen.getByRole('grid')).toHaveAttribute('aria-busy', 'true');
      expect(container.firstElementChild).toHaveClass('is-loading');
      rerender(<EventCalendar defaultDate={OCT_20} />);
      expect(screen.getByRole('grid')).not.toHaveAttribute('aria-busy');
      expect(container.firstElementChild).not.toHaveClass('is-loading');
    });

    it('leaves out an event with an invalid date, with one warning', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      setup({
        events: [
          standup,
          { id: 'bad', title: 'Bad', start: new Date(NaN), end: at(20) },
          { id: 'worse', title: 'Worse', start: at(20), end: new Date(NaN) },
        ],
      });
      expect(screen.queryByText(/Bad|Worse/)).toBeNull();
      expect(eventButton(/^Standup/)).toBeInTheDocument();
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0][0]).toMatch(/not a valid Date/);
    });
  });

  describe('month keyboard', () => {
    it('has one tab stop, on the day of the date', () => {
      const { container } = setup();
      const stops = container.querySelectorAll(
        '[role="gridcell"][tabindex="0"]'
      );
      expect(stops).toHaveLength(1);
      expect(stops[0]).toBe(dayCell(/^Tuesday, October 20/));
      expect(
        container.querySelectorAll('[role="gridcell"][tabindex="-1"]')
      ).toHaveLength(41);
    });

    it.each([
      ['ArrowLeft', {}, /^Monday, October 19/],
      ['ArrowRight', {}, /^Wednesday, October 21/],
      ['ArrowUp', {}, /^Tuesday, October 13/],
      ['ArrowDown', {}, /^Tuesday, October 27/],
      ['Home', {}, /^Sunday, October 18/],
      ['End', {}, /^Saturday, October 24/],
    ])('%s moves focus within the month', (key, init, name) => {
      const onDateChange = vi.fn();
      const { container } = setup({ onDateChange });
      const start = focused(container);
      start.focus();
      press(start, key, init);
      expect(dayCell(name)).toHaveFocus();
      expect(focused(container)).toBe(dayCell(name));
      expect(onDateChange).not.toHaveBeenCalled();
    });

    it.each([
      ['PageUp', {}, 'September 2026', /^Sunday, September 20/],
      ['PageDown', {}, 'November 2026', /^Friday, November 20/],
      ['PageUp', { shiftKey: true }, 'October 2025', /^Monday, October 20/],
      [
        'PageDown',
        { shiftKey: true },
        'October 2027',
        /^Wednesday, October 20/,
      ],
    ])('%s %o turns to %s', (key, init, heading, name) => {
      const onDateChange = vi.fn();
      const { container } = setup({ onDateChange });
      const start = focused(container);
      start.focus();
      press(start, key, init);
      expect(title(container)).toBe(heading);
      expect(dayCell(name)).toHaveFocus();
      expect(onDateChange).toHaveBeenCalledTimes(1);
    });

    it('turns the month when an arrow leaves it', () => {
      const onDateChange = vi.fn();
      const { container } = setup({ defaultDate: at(31), onDateChange });
      const start = focused(container);
      start.focus();
      press(start, 'ArrowRight');
      expect(title(container)).toBe('November 2026');
      expect(dayCell(/^Sunday, November 1, 2026/)).toHaveFocus();
      expect(onDateChange).toHaveBeenCalledWith(new Date(2026, 10, 1));
    });

    it('keeps the tab stop on the held date when a move is not followed', () => {
      const { container } = setup({ date: at(31) });
      const start = focused(container);
      start.focus();
      // A month on is nowhere on October's grid.
      press(start, 'PageDown');
      expect(title(container)).toBe('October 2026');
      expect(focused(container)).toBe(dayCell(/^Saturday, October 31/));
      expect(focused(container)).toHaveFocus();
    });

    it('moves the tab stop to a day of the next month that is on show, held date or not', () => {
      const { container } = setup({ date: at(31) });
      const start = focused(container);
      start.focus();
      press(start, 'ArrowRight');
      expect(title(container)).toBe('October 2026');
      const november = dayCell(/^Sunday, November 1, 2026/);
      expect(november).toHaveClass('is-outside');
      expect(focused(container)).toBe(november);
      expect(november).toHaveFocus();
    });

    it('puts the tab stop back on the period\u2019s day when the header moves it', () => {
      const { container } = setup({ defaultDate: at(14) });
      // The 5th of October is on September's grid too, as a day beside it.
      fireEvent.click(dayCell(/^Monday, October 5, 2026/));
      expect(focused(container)).toBe(dayCell(/^Monday, October 5, 2026/));
      fireEvent.click(eventButton('Previous month'));
      expect(title(container)).toBe('September 2026');
      expect(dayCell(/^Monday, October 5, 2026/)).toHaveClass('is-outside');
      expect(focused(container)).toBe(dayCell(/^Monday, September 14, 2026/));
      fireEvent.click(dayCell(/^Monday, October 5, 2026/));
      fireEvent.click(eventButton('Next month'));
      expect(focused(container)).toBe(dayCell(/^Wednesday, October 14, 2026/));
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(2026, 8, 20, 12));
      // The 1st of October is on September's grid.
      fireEvent.click(dayCell(/^Thursday, October 1, 2026/));
      fireEvent.click(eventButton('Today'));
      expect(title(container)).toBe('September 2026');
      expect(focused(container)).toBe(dayCell(/^Sunday, September 20, 2026/));
    });

    it('waits for a held date that arrives a render later before it moves focus', () => {
      const Late = () => {
        const [date, setDate] = useState(at(31));
        const [next, setNext] = useState<Date | null>(null);
        return (
          <>
            <button type="button" onClick={() => next && setDate(next)}>
              Apply
            </button>
            <EventCalendar
              locale="en-US"
              date={date}
              onDateChange={setNext}
              events={[]}
            />
          </>
        );
      };
      const { container } = render(<Late />);
      const start = focused(container);
      start.focus();
      press(start, 'PageDown');
      // Nothing has moved yet, and focus is where it was.
      expect(title(container)).toBe('October 2026');
      expect(start).toHaveFocus();
      // The app passes the new date while focus is still in the calendar.
      fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
      expect(title(container)).toBe('November 2026');
      expect(dayCell(/^Monday, November 30, 2026/)).toHaveFocus();
    });

    it('drops a move the app never followed once focus has gone elsewhere', () => {
      const Late = () => {
        const [date, setDate] = useState(at(31));
        const [next, setNext] = useState<Date | null>(null);
        const [, redraw] = useState(0);
        return (
          <>
            <button type="button" onClick={() => redraw(n => n + 1)}>
              Redraw
            </button>
            <button type="button" onClick={() => next && setDate(next)}>
              Apply
            </button>
            <EventCalendar
              locale="en-US"
              date={date}
              onDateChange={setNext}
              events={[]}
            />
          </>
        );
      };
      const { container } = render(<Late />);
      const start = focused(container);
      start.focus();
      press(start, 'PageDown');
      // The reader goes on to something outside the calendar, which draws
      // again, and only then does the date arrive.
      const redraw = screen.getByRole('button', { name: 'Redraw' });
      redraw.focus();
      fireEvent.click(redraw);
      const apply = screen.getByRole('button', { name: 'Apply' });
      apply.focus();
      fireEvent.click(apply);
      expect(title(container)).toBe('November 2026');
      expect(apply).toHaveFocus();
    });

    it('reads the keys on a day of the next month from that day, not from the held date', () => {
      const onSlotClick = vi.fn();
      const { container } = setup({ date: OCT_20, onSlotClick });
      const november = dayCell(/^Monday, November 2, 2026/);
      fireEvent.click(november);
      expect(onSlotClick).toHaveBeenLastCalledWith(
        new Date(2026, 10, 2),
        new Date(2026, 10, 3)
      );
      expect(focused(container)).toBe(november);
      press(november, 'Enter');
      expect(onSlotClick).toHaveBeenCalledTimes(2);
      expect(onSlotClick).toHaveBeenLastCalledWith(
        new Date(2026, 10, 2),
        new Date(2026, 10, 3)
      );
      press(november, 'ArrowRight');
      expect(focused(container)).toBe(dayCell(/^Tuesday, November 3, 2026/));
    });

    it('moves the other way in a right-to-left calendar', () => {
      const { container } = setup({ dir: 'rtl' });
      const start = focused(container);
      start.focus();
      press(start, 'ArrowLeft');
      expect(dayCell(/^Wednesday, October 21/)).toHaveFocus();
      press(document.activeElement!, 'ArrowRight');
      press(document.activeElement!, 'ArrowRight');
      expect(dayCell(/^Monday, October 19/)).toHaveFocus();
    });

    it('gives the focused day to onSlotClick on Enter and Space', () => {
      const onSlotClick = vi.fn();
      const { container } = setup({ onSlotClick });
      const start = focused(container);
      press(start, 'Enter');
      expect(onSlotClick).toHaveBeenLastCalledWith(at(20), at(21));
      press(start, 'ArrowRight');
      press(focused(container), ' ');
      expect(onSlotClick).toHaveBeenLastCalledWith(at(21), at(22));
      expect(onSlotClick).toHaveBeenCalledTimes(2);
    });

    it('takes Enter with no onSlotClick, and leaves other keys alone', () => {
      const { container } = setup();
      const start = focused(container);
      expect(press(start, 'Enter')).toBe(false);
      expect(press(start, 'a')).toBe(true);
      expect(focused(container)).toBe(start);
    });

    it('leaves a key on an event inside a day to the event', () => {
      const onSlotClick = vi.fn();
      const { container } = setup({ onSlotClick });
      const before = focused(container);
      const chip = eventButton(/^Standup/);
      expect(press(chip, 'ArrowRight')).toBe(true);
      expect(press(chip, 'Enter')).toBe(true);
      expect(focused(container)).toBe(before);
      expect(onSlotClick).not.toHaveBeenCalled();
    });

    it('moves the tab stop to a day that takes focus, but not for an event in it', () => {
      const { container } = setup();
      const monday = dayCell(/^Monday, October 19/);
      fireEvent.focus(monday);
      expect(focused(container)).toBe(monday);
      fireEvent.focus(eventButton(/^Standup/));
      expect(focused(container)).toBe(monday);
    });
  });

  describe('templates', () => {
    it('draws eventTemplate in place of the time and title, with the state of each piece', () => {
      const states: EventCalendarEventState[] = [];
      setup({
        events: [standup, { ...deploy, start: at(24, 22), end: at(25, 2) }],
        eventTemplate: (event, state) => {
          states.push(state);
          return <em>{`${event.title}!`}</em>;
        },
      });
      const chip = eventButton(/^Standup/);
      expect(chip.querySelector('em')).toHaveTextContent('Standup!');
      expect(chip.querySelector('.event-calendar-event-title')).toBeNull();
      expect(states).toEqual([
        {
          view: 'month',
          layout: 'chip',
          time: '09:00',
          startsBefore: false,
          endsAfter: false,
        },
        // Saturday night into Sunday: a piece in each week.
        {
          view: 'month',
          layout: 'bar',
          time: '22:00',
          startsBefore: false,
          endsAfter: true,
        },
        {
          view: 'month',
          layout: 'bar',
          time: '22:00',
          startsBefore: true,
          endsAfter: false,
        },
      ]);
    });

    it('tells eventTemplate about a block and an all-day bar in the week view', () => {
      const states: Record<string, EventCalendarEventState> = {};
      setup({
        defaultView: 'week',
        eventTemplate: (event, state) => {
          states[event.id] = state;
          return event.title;
        },
      });
      expect(states.standup).toEqual({
        view: 'week',
        layout: 'block',
        time: '09:00 – 09:30',
        startsBefore: false,
        endsAfter: false,
      });
      expect(states.offsite).toMatchObject({ layout: 'bar', time: '' });
    });

    it('passes fields of your own through to the templates and the click', () => {
      interface Meeting extends EventCalendarEvent {
        room: string;
      }
      const meeting: Meeting = { ...standup, room: 'Atlas' };
      const onEventClick = vi.fn((event: Meeting) => event.room);
      render(
        <EventCalendar<Meeting>
          locale="en-US"
          defaultDate={OCT_20}
          events={[meeting]}
          eventTemplate={event => event.room}
          getEventLabel={(event, label) => `${event.room}: ${label}`}
          onEventClick={onEventClick}
        />
      );
      const chip = eventButton(
        'Atlas: Standup, Tuesday, October 20, 2026, 09:00 – 09:30'
      );
      expect(chip).toHaveTextContent(/^Atlas/);
      fireEvent.click(chip);
      expect(onEventClick).toHaveReturnedWith('Atlas');
    });
  });

  describe('locale', () => {
    it('writes the title, the names and the event names in the locale', () => {
      const { container } = setup({ locale: 'fr-FR' });
      expect(title(container)).toBe('octobre 2026');
      expect(
        screen.getByRole('columnheader', { name: 'mardi' })
      ).toHaveTextContent('mar.');
      expect(
        eventButton(/^Standup, mardi 20 octobre 2026, 09:00/)
      ).toBeVisible();
      // Outside a LocaleProvider the week still starts on Sunday.
      expect(screen.getAllByRole('columnheader')[0]).toHaveTextContent('dim.');
    });

    it("takes a LocaleProvider's locale, first day of the week and digits", () => {
      const { container } = render(
        <LocaleProvider locale="ar-EG">
          <EventCalendar defaultDate={OCT_20} events={[standup]} />
        </LocaleProvider>
      );
      // Egypt's week starts on Saturday.
      expect(screen.getAllByRole('columnheader')[0]).toHaveAttribute(
        'aria-label',
        new Intl.DateTimeFormat('ar-EG', { weekday: 'long' }).format(at(17))
      );
      expect(
        container.querySelector('[data-focused] .event-calendar-day-number')
      ).toHaveTextContent('٢٠');
      expect(
        container.querySelector('.event-calendar-event-time')
      ).toHaveTextContent('٠٩:٠٠');
    });

    it('puts a locale of its own on its root inside a LocaleProvider', () => {
      const { container } = render(
        <LocaleProvider locale="ar-EG">
          <EventCalendar locale="fr-FR" defaultDate={OCT_20} />
        </LocaleProvider>
      );
      const root = container.querySelector('.event-calendar')!;
      expect(root).toHaveAttribute('lang', 'fr-FR');
      expect(root).toHaveAttribute('dir', 'ltr');
      // France's week starts on Monday.
      expect(screen.getAllByRole('columnheader')[0]).toHaveTextContent('lun.');
    });

    it('starts the week on firstDayOfWeek', () => {
      setup({ firstDayOfWeek: 1, defaultView: 'week' });
      expect(title(document.body)).toBe('Oct 19, 2026 – Oct 25, 2026');
    });

    it('writes times on a 12-hour clock with hourFormat="12"', () => {
      setup({
        hourFormat: '12',
        defaultView: 'week',
        events: [
          standup,
          { id: 'noon', title: 'Lunch', start: at(20, 12), end: at(20, 13, 5) },
          { id: 'late', title: 'Late', start: at(21, 0, 15), end: at(21, 1) },
        ],
      });
      expect(eventButton(/^Standup, .*, 9:00 AM – 9:30 AM$/)).toBeVisible();
      expect(eventButton(/^Lunch, .*, 12:00 PM – 1:05 PM$/)).toBeVisible();
      expect(eventButton(/^Late, .*, 12:15 AM – 1:00 AM$/)).toBeVisible();
      const hours = Array.from(
        document.querySelectorAll('.event-calendar-hour'),
        hour => hour.textContent
      );
      expect(hours.slice(0, 2)).toEqual(['12 AM', '1 AM']);
      expect(hours.slice(12, 14)).toEqual(['12 PM', '1 PM']);
      expect(hours).toHaveLength(24);
    });
  });

  describe('week view', () => {
    it('heads each day, and draws no month grid', () => {
      const { container } = setup({ defaultView: 'week' });
      expect(screen.queryByRole('grid')).toBeNull();
      const heads = container.querySelectorAll('.event-calendar-day-head');
      expect(Array.from(heads, head => head.textContent)).toEqual([
        'Sun 18',
        'Mon 19',
        'Tue 20',
        'Wed 21',
        'Thu 22',
        'Fri 23',
        'Sat 24',
      ]);
    });

    it('marks today, and draws a line at the current time that moves with the clock', () => {
      vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
      vi.setSystemTime(at(20, 6, 0));
      const { container, unmount } = setup({ defaultView: 'week' });
      expect(
        container.querySelector('.event-calendar-day-head.is-today')
      ).toHaveTextContent('Tue 20');
      expect(
        container.querySelectorAll('.event-calendar-column.is-today')
      ).toHaveLength(1);
      const line = () =>
        container.querySelector<HTMLElement>('.event-calendar-now');
      expect(line()).toHaveAttribute('aria-hidden', 'true');
      expect(line()!.style.top).toBe('25%');
      expect(
        container.querySelectorAll('.event-calendar-column')[2]
      ).toContainElement(line());
      vi.setSystemTime(at(20, 12, 0));
      act(() => {
        vi.advanceTimersByTime(60000);
      });
      expect(line()!.style.top).toBe('50.0694%');
      // The timer goes with the calendar.
      unmount();
      expect(vi.getTimerCount()).toBe(0);
    });

    it('draws no line outside the hours on show, in another week or in the month view', () => {
      vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
      vi.setSystemTime(at(20, 6, 0));
      const { container, rerender } = setup({
        defaultView: 'week',
        minTime: '08:00',
      });
      expect(container.querySelector('.event-calendar-now')).toBeNull();
      rerender(
        <EventCalendar
          defaultView="week"
          defaultDate={OCT_20}
          maxTime="06:00"
        />
      );
      expect(container.querySelector('.event-calendar-now')).toBeNull();
      fireEvent.click(eventButton('Next week'));
      expect(container.querySelector('.is-today')).toBeNull();
      fireEvent.click(screen.getByRole('radio', { name: 'Month' }));
      expect(container.querySelector('.event-calendar-now')).toBeNull();
      // The month view has no line to move, so it keeps no timer.
      expect(vi.getTimerCount()).toBe(0);
    });

    it('puts all-day events in the all-day row, as bars across their days', () => {
      const { container } = setup({ defaultView: 'week' });
      const row = container.querySelector('.event-calendar-all-day')!;
      expect(row.firstElementChild).toHaveTextContent('All day');
      const cells = row.querySelectorAll('.event-calendar-all-day-cell');
      expect(cells).toHaveLength(7);
      const bar = within(cells[3] as HTMLElement).getByRole('button', {
        name: /^Offsite/,
      });
      expect(bar).toHaveClass('is-event-bar');
      expect(bar).toHaveAttribute('data-span', '3');
      // Every all-day event is drawn, whatever maxEventsPerDay says.
      expect(row.querySelector('.event-calendar-more')).toBeNull();
    });

    it('places timed events on the grid by their time, with their time under the title', () => {
      const { container } = setup({ defaultView: 'week' });
      const columns = container.querySelectorAll('.event-calendar-column');
      expect(columns).toHaveLength(7);
      const block = within(columns[2] as HTMLElement).getByRole('button', {
        name: 'Standup, Tuesday, October 20, 2026, 09:00 – 09:30',
      });
      expect(block).toHaveClass('is-event-block');
      expect(block).not.toHaveAttribute('data-span');
      expect(block.style.top).toBe('37.5%');
      expect(block.style.height).toBe('2.0833%');
      expect(block.style.insetInlineStart).toBe('0%');
      expect(block.style.width).toBe('100%');
      expect(
        block.querySelector('.event-calendar-event-content')
      ).toHaveTextContent('Standup 09:00 – 09:30');
      expect(
        block.querySelector('.event-calendar-event-content')!.firstElementChild
      ).toHaveClass('event-calendar-event-title');
    });

    it('splits an event that crosses midnight between its two days', () => {
      const { container } = setup({ defaultView: 'week' });
      const columns = container.querySelectorAll('.event-calendar-column');
      const first = within(columns[4] as HTMLElement).getByRole('button', {
        name: /^Deploy/,
      });
      const second = within(columns[5] as HTMLElement).getByRole('button', {
        name: /^Deploy/,
      });
      expect(first.style.top).toBe('91.6667%');
      expect(first).toHaveClass('is-continued-after');
      expect(second.style.top).toBe('0%');
      expect(second.style.height).toBe('8.3333%');
      expect(second).toHaveClass('is-continued-before');
    });

    it('puts overlapping events side by side', () => {
      setup({
        defaultView: 'week',
        events: [
          { id: 'a', title: 'A', start: at(20, 9), end: at(20, 11) },
          { id: 'b', title: 'B', start: at(20, 10), end: at(20, 12) },
        ],
      });
      const a = eventButton(/^A,/);
      const b = eventButton(/^B,/);
      expect([a.style.insetInlineStart, a.style.width]).toEqual(['0%', '50%']);
      expect([b.style.insetInlineStart, b.style.width]).toEqual(['50%', '50%']);
    });

    it('puts a short event beside the one that starts in the room its title takes', () => {
      setup({
        defaultView: 'week',
        events: [
          { id: 'a', title: 'A', start: at(20, 9), end: at(20, 9, 15) },
          { id: 'b', title: 'B', start: at(20, 9, 15), end: at(20, 9, 45) },
        ],
      });
      const a = eventButton(/^A,/);
      const b = eventButton(/^B,/);
      // A quarter of an hour is drawn 27 minutes tall, so B can't sit under
      // it from 9:15 without covering its title.
      expect(a.style.height).toBe(`${Number(((27 / 1440) * 100).toFixed(4))}%`);
      expect([a.style.insetInlineStart, a.style.width]).toEqual(['0%', '50%']);
      expect([b.style.insetInlineStart, b.style.width]).toEqual(['50%', '50%']);
    });

    it('draws the lines of the slots, out of the accessibility tree, with no onSlotClick', () => {
      const { container } = setup({ defaultView: 'week', loading: true });
      const slots = container.querySelector('.event-calendar-slots')!;
      expect(slots).toHaveAttribute('aria-hidden', 'true');
      expect(slots).not.toHaveAttribute('role');
      expect(slots.querySelectorAll('.event-calendar-slot-row')).toHaveLength(
        48
      );
      expect(
        slots.querySelectorAll('.event-calendar-slot-row.is-hour')
      ).toHaveLength(24);
      expect(slots.querySelectorAll('.event-calendar-slot')).toHaveLength(336);
      expect(slots.querySelector('[tabindex], [role]')).toBeNull();
      expect(container.querySelector('.event-calendar-time')).toHaveAttribute(
        'aria-busy',
        'true'
      );
      expect(container.querySelector('.event-calendar-axis')).toHaveAttribute(
        'aria-hidden',
        'true'
      );
    });
  });

  describe('time slots', () => {
    const slots = (props: Partial<Props> = {}) => {
      const onSlotClick = vi.fn();
      const utils = setup({
        defaultView: 'week',
        minTime: '08:00',
        maxTime: '18:00',
        onSlotClick,
        ...props,
      });
      return { onSlotClick, ...utils };
    };
    const slot = (name: string) => screen.getByRole('gridcell', { name });

    it('are a grid with one tab stop, named by day and time', () => {
      const { container } = slots();
      const grid = screen.getByRole('grid', { name: 'Time slots' });
      expect(grid).not.toHaveAttribute('aria-hidden');
      expect(within(grid).getAllByRole('row')).toHaveLength(20);
      expect(within(grid).getAllByRole('gridcell')).toHaveLength(140);
      const stops = container.querySelectorAll(
        '[role="gridcell"][tabindex="0"]'
      );
      expect(stops).toHaveLength(1);
      expect(stops[0]).toBe(slot('Tuesday, October 20, 2026, 08:00'));
    });

    it('give a clicked slot to onSlotClick, slotMinutes long', () => {
      const { onSlotClick, container } = slots();
      const cell = slot('Wednesday, October 21, 2026, 10:30');
      fireEvent.click(cell);
      expect(onSlotClick).toHaveBeenCalledWith(at(21, 10, 30), at(21, 11));
      fireEvent.focus(cell);
      expect(focused(container)).toBe(cell);
    });

    it('move with the arrows, stop at the first and last slot, and press with Enter and Space', () => {
      const { onSlotClick, container } = slots();
      const start = focused(container);
      start.focus();
      press(start, 'ArrowUp');
      expect(focused(container)).toBe(start);
      press(start, 'ArrowDown');
      expect(slot('Tuesday, October 20, 2026, 08:30')).toHaveFocus();
      press(focused(container), 'ArrowRight');
      expect(slot('Wednesday, October 21, 2026, 08:30')).toHaveFocus();
      press(focused(container), 'Enter');
      expect(onSlotClick).toHaveBeenLastCalledWith(at(21, 8, 30), at(21, 9));
      press(focused(container), 'ArrowLeft');
      press(focused(container), 'ArrowUp');
      press(focused(container), ' ');
      expect(onSlotClick).toHaveBeenLastCalledWith(at(20, 8), at(20, 8, 30));
      for (let i = 0; i < 25; i++) press(focused(container), 'ArrowDown');
      expect(slot('Tuesday, October 20, 2026, 17:30')).toHaveFocus();
      expect(press(focused(container), 'a')).toBe(true);
    });

    it('go to the ends of the week with Home and End, and turn the week at its edge', () => {
      const { container } = slots();
      const start = focused(container);
      start.focus();
      press(start, 'End');
      expect(slot('Saturday, October 24, 2026, 08:00')).toHaveFocus();
      press(focused(container), 'ArrowRight');
      expect(title(container)).toBe('Oct 25, 2026 – Oct 31, 2026');
      expect(slot('Sunday, October 25, 2026, 08:00')).toHaveFocus();
      press(focused(container), 'ArrowLeft');
      expect(title(container)).toBe('Oct 18, 2026 – Oct 24, 2026');
      press(focused(container), 'Home');
      expect(slot('Sunday, October 18, 2026, 08:00')).toHaveFocus();
    });

    it('turn the week with PageUp and PageDown, Shift or not', () => {
      const { container } = slots();
      const start = focused(container);
      start.focus();
      press(start, 'PageDown');
      expect(slot('Tuesday, October 27, 2026, 08:00')).toHaveFocus();
      press(focused(container), 'PageUp', { shiftKey: true });
      press(focused(container), 'PageUp');
      expect(slot('Tuesday, October 13, 2026, 08:00')).toHaveFocus();
    });

    it('in the day view move by a day, and Home and End do nothing', () => {
      const { container } = slots({ defaultView: 'day' });
      expect(container.querySelector('.event-calendar-day-heads')).toBeNull();
      expect(screen.getAllByRole('gridcell')).toHaveLength(20);
      const start = focused(container);
      start.focus();
      expect(press(start, 'Home')).toBe(true);
      expect(press(start, 'End')).toBe(true);
      press(start, 'ArrowRight');
      expect(title(container)).toBe('Wednesday, October 21, 2026');
      expect(slot('Wednesday, October 21, 2026, 08:00')).toHaveFocus();
      press(focused(container), 'PageUp');
      expect(title(container)).toBe('Tuesday, October 20, 2026');
      press(focused(container), 'PageDown', { shiftKey: true });
      expect(title(container)).toBe('Wednesday, October 21, 2026');
    });

    it('keep one tab stop when the slot it was on leaves the hours on show', () => {
      const { container, rerender } = slots();
      press(focused(container), 'ArrowDown');
      rerender(
        <EventCalendar
          locale="en-US"
          defaultDate={OCT_20}
          defaultView="week"
          minTime="12:00"
          onSlotClick={() => {}}
        />
      );
      expect(focused(container)).toBe(slot('Tuesday, October 20, 2026, 12:00'));
    });
  });

  describe('the hours on show', () => {
    const rows = (container: HTMLElement) =>
      container.querySelectorAll('.event-calendar-slot-row').length;
    const hours = (container: HTMLElement) =>
      Array.from(
        container.querySelectorAll<HTMLElement>('.event-calendar-hour'),
        hour => [hour.textContent, hour.style.top]
      );

    it('run from minTime to maxTime in slots of slotMinutes', () => {
      const { container } = setup({
        defaultView: 'day',
        minTime: '09:00',
        maxTime: '12:00',
        slotMinutes: 60,
      });
      expect(rows(container)).toBe(3);
      expect(hours(container)).toEqual([
        ['09:00', '0%'],
        ['10:00', '33.3333%'],
        ['11:00', '66.6667%'],
      ]);
      // Half an hour in hour-long slots is shorter than the shortest block,
      // nine tenths of a slot, which holds a line of the title.
      expect(eventButton(/^Standup/).style.height).toBe('30%');
    });

    it('label the first whole hour when minTime is between hours', () => {
      const { container } = setup({
        defaultView: 'day',
        minTime: '08:30',
        maxTime: '10:30',
      });
      expect(rows(container)).toBe(4);
      expect(hours(container)).toEqual([
        ['09:00', '25%'],
        ['10:00', '75%'],
      ]);
      expect(
        container.querySelectorAll('.event-calendar-slot-row.is-hour')
      ).toHaveLength(2);
    });

    it('run past maxTime to the end of its slot, or stop a slot short of midnight', () => {
      const { container, rerender } = setup({
        defaultView: 'day',
        minTime: '08:00',
        maxTime: '09:30',
        slotMinutes: 60,
      });
      expect(rows(container)).toBe(2);
      rerender(
        <EventCalendar
          defaultView="day"
          defaultDate={OCT_20}
          slotMinutes={50}
        />
      );
      // 28 slots of 50 minutes end at 23:20. A 29th would pass midnight.
      expect(rows(container)).toBe(28);
    });

    it.each([
      [1, 288],
      [7.9, 205],
      [NaN, 48],
      [Infinity, 48],
      [5000, 1],
    ])('read slotMinutes %s as a slot that gives %s rows', (minutes, count) => {
      const { container } = setup({ defaultView: 'day', slotMinutes: minutes });
      expect(rows(container)).toBe(count);
    });

    it.each([
      ['minTime', { minTime: '8am' }],
      ['maxTime', { maxTime: '25:00' }],
    ])(
      'show the whole day for a %s they cannot read, with a warning',
      (_n, p) => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const { container } = setup({ defaultView: 'day', ...p });
        expect(rows(container)).toBe(48);
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0][0]).toMatch(/"HH:mm"/);
      }
    );

    it('show the whole day for a maxTime at or before minTime, with a warning', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { container } = setup({
        defaultView: 'day',
        minTime: '12:00',
        maxTime: '12:00',
      });
      expect(rows(container)).toBe(48);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0][0]).toMatch(/at or before/);
    });
  });

  describe('server rendering', () => {
    it('renders nothing that depends on the clock or on how a locale is spelled, and hydrates clean', async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(at(20, 10));
      const ui = (
        <EventCalendar
          locale="en-US"
          defaultDate={OCT_20}
          events={[standup, offsite]}
          maxEventsPerDay={0}
          onEventClick={() => {}}
        />
      );
      const container = document.createElement('div');
      container.innerHTML = renderToString(ui);
      expect(container.innerHTML).not.toContain('is-today');
      expect(container.innerHTML).not.toContain('aria-current');
      expect(container.innerHTML).not.toContain('event-calendar-sr-only');
      for (const cell of container.querySelectorAll(
        '[role="gridcell"], [role="columnheader"], .event-calendar-more'
      )) {
        expect(cell).not.toHaveAttribute('aria-label');
      }
      // Until it hydrates, "more" is named by what it shows.
      expect(
        within(container).getAllByRole('button', { name: '+1 more' })
      ).toHaveLength(4);
      document.body.appendChild(container);
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      let root: ReturnType<typeof hydrateRoot> | undefined;
      try {
        await act(async () => {
          root = hydrateRoot(container, ui);
        });
        expect(errorSpy).not.toHaveBeenCalled();
        expect(
          within(container).getByRole('gridcell', {
            name: /^Tuesday, October 20, 2026, 1 event /,
          })
        ).toHaveClass('is-today');
      } finally {
        await act(async () => root?.unmount());
        container.remove();
      }
    });

    it('server-renders the time grid with no line, and names an event by its content and a slot by its time', async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(at(20, 10));
      const ui = (
        <EventCalendar
          defaultDate={OCT_20}
          defaultView="week"
          events={[standup]}
          onEventClick={() => {}}
          onSlotClick={() => {}}
        />
      );
      const container = document.createElement('div');
      container.innerHTML = renderToString(ui);
      expect(container.querySelector('.event-calendar-now')).toBeNull();
      expect(container.innerHTML).not.toContain('is-today');
      const block = container.querySelector('.is-event-block')!;
      expect(block.tagName).toBe('BUTTON');
      expect(block).toHaveTextContent(/^Standup\s+09:00 – 09:30$/);
      // The space before the time is outside it, so the title's line can
      // end there and the time, which never breaks, goes to the next.
      expect(
        block.querySelector('.event-calendar-event-time')
      ).toHaveTextContent(/^09:00 – 09:30$/);
      expect(
        block.querySelector('.event-calendar-event-time')!.textContent
      ).toBe('09:00 – 09:30');
      expect(block.firstElementChild).not.toHaveAttribute('aria-hidden');
      expect(
        within(container).getAllByRole('gridcell', { name: '09:00' })
      ).toHaveLength(7);
      document.body.appendChild(container);
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      let root: ReturnType<typeof hydrateRoot> | undefined;
      try {
        await act(async () => {
          root = hydrateRoot(container, ui);
        });
        expect(errorSpy).not.toHaveBeenCalled();
        expect(container.querySelector('.event-calendar-now')).not.toBeNull();
      } finally {
        await act(async () => root?.unmount());
        container.remove();
      }
    });
  });

  // The 8th of March 2026 is 23 hours long in New York and the 1st of
  // November is 25, and the grid still reads the wall clock.
  describe('on a day the clocks change', () => {
    const zone = process.env.TZ;
    beforeAll(() => {
      process.env.TZ = 'America/New_York';
    });
    afterAll(() => {
      if (zone === undefined) delete process.env.TZ;
      else process.env.TZ = zone;
    });

    it.each([
      ['spring forward', 2, 8, 23],
      ['fall back', 10, 1, 25],
    ])(
      'on the day of the %s, puts an event and the current-time line at their wall-clock times',
      (_name, month, day, length) => {
        expect(
          (new Date(2026, month, day + 1).getTime() -
            new Date(2026, month, day).getTime()) /
            3600000
        ).toBe(length);
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date(2026, month, day, 15, 30));
        const { container } = render(
          <EventCalendar
            locale="en-US"
            defaultView="day"
            defaultDate={new Date(2026, month, day)}
            events={[
              {
                id: 1,
                title: 'Brunch',
                start: new Date(2026, month, day, 9),
                end: new Date(2026, month, day, 10),
              },
              {
                id: 2,
                title: 'Weekend',
                start: new Date(2026, month, day),
                end: new Date(2026, month, day + 2),
                allDay: true,
              },
            ]}
            onEventClick={() => {}}
          />
        );
        const brunch = eventButton(/^Brunch/);
        expect(brunch.style.top).toBe('37.5%');
        expect(brunch.style.height).toBe('4.1667%');
        expect(
          container.querySelector<HTMLElement>('.event-calendar-now')!.style.top
        ).toBe('64.5833%');
        expect(eventButton(/^Weekend/)).toHaveClass('is-continued-after');
        fireEvent.click(screen.getByRole('radio', { name: 'Month' }));
        // Three days, whatever their length in hours.
        const pieces = screen.getAllByRole('button', { name: /^Weekend/ });
        expect(
          pieces.reduce(
            (days, piece) => days + Number(piece.getAttribute('data-span')),
            0
          )
        ).toBe(3);
      }
    );

    it('gives a slot of the hour the clocks skip as the hour after, half an hour long', () => {
      const onSlotClick = vi.fn();
      render(
        <EventCalendar
          locale="en-US"
          defaultView="day"
          defaultDate={new Date(2026, 2, 8)}
          onSlotClick={onSlotClick}
        />
      );
      fireEvent.click(
        screen.getByRole('gridcell', { name: 'Sunday, March 8, 2026, 02:00' })
      );
      const [start, end] = onSlotClick.mock.calls[0];
      expect([start.getHours(), start.getMinutes()]).toEqual([3, 0]);
      expect(end.getTime() - start.getTime()).toBe(30 * 60000);
      fireEvent.click(
        screen.getByRole('gridcell', { name: 'Sunday, March 8, 2026, 09:00' })
      );
      expect(onSlotClick).toHaveBeenLastCalledWith(
        new Date(2026, 2, 8, 9),
        new Date(2026, 2, 8, 9, 30)
      );
    });
  });
});
