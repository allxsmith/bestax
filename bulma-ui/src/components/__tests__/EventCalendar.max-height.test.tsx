import { renderToString } from 'react-dom/server';
import { act, fireEvent, render, screen } from '@testing-library/react';
import {
  EventCalendar,
  type EventCalendarEvent,
  type EventCalendarProps,
  type EventCalendarView,
} from '../EventCalendar';
import { ConfigProvider } from '../../helpers/Config';
import { resetDevWarnings } from '../../helpers/devWarnings';

// jsdom lays nothing out, so these give the calendar's boxes the heights a
// test says. The layout itself is checked in browsers.
const size = {
  /** The element that scrolls: the most it shows. */
  view: 300,
  heads: 60,
  allDay: 30,
  /** Every hour, 24 of them by default. */
  hours: 1200,
};
const stock = { ...size };

let observers: { boxes: Element[]; run: () => void }[] = [];
const resize = () => act(() => observers.forEach(observer => observer.run()));

const content = (el: Element) =>
  Array.from(el.children).reduce(
    (sum, child) => sum + (child as HTMLElement).offsetHeight,
    0
  );
const isView = (el: Element) => el.matches('[class*="has-max-height"]');

const OCT_20 = new Date(2026, 9, 20);
const events: EventCalendarEvent[] = [
  {
    id: 'standup',
    title: 'Standup',
    start: new Date(2026, 9, 20, 9),
    end: new Date(2026, 9, 20, 9, 30),
  },
  { id: 'offsite', title: 'Offsite', start: OCT_20, end: OCT_20, allDay: true },
];

type Props = Partial<EventCalendarProps<EventCalendarEvent>>;
const calendar = (props: Props = {}) => (
  <EventCalendar
    locale="en-US"
    defaultDate={OCT_20}
    defaultView="week"
    events={events}
    onSlotClick={() => {}}
    {...props}
  />
);
const time = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[data-view]')!;
const tabStop = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[data-focused="true"]')!;
const stuck = (el: HTMLElement) => ({
  heads: el.style.getPropertyValue('--event-calendar-heads-size'),
  both: el.style.getPropertyValue('--event-calendar-stuck-size'),
  allDayScrolls: el.hasAttribute('data-all-day-scrolls'),
});

describe('EventCalendar maxHeight and scrollToTime', () => {
  beforeEach(() => {
    Object.assign(size, stock);
    observers = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        boxes: Element[] = [];
        constructor(public run: () => void) {}
        observe(box: Element) {
          this.boxes.push(box);
          if (!observers.includes(this)) observers.push(this);
        }
        disconnect() {
          observers = observers.filter(observer => observer !== this);
        }
      }
    );
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(
      function (this: HTMLElement) {
        const has = (name: string) => this.matches(`[class*="${name}"]`);
        if (has('event-calendar-day-heads')) return size.heads;
        if (has('event-calendar-all-day') && !has('all-day-cell'))
          return size.allDay;
        if (has('event-calendar-time-body')) return size.hours;
        return 0;
      }
    );
    vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(
      function (this: Element) {
        return isView(this) && size.view ? content(this) : 0;
      }
    );
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockImplementation(
      function (this: Element) {
        return isView(this) ? Math.min(size.view, content(this)) : 0;
      }
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    resetDevWarnings();
  });

  describe('with neither set', () => {
    it.each<EventCalendarView>(['week', 'day'])(
      'leaves the %s view as it was',
      view => {
        const { container } = render(calendar({ defaultView: view }));
        const el = time(container);
        expect(el.getAttributeNames().sort()).toEqual([
          'class',
          'data-view',
          'tabindex',
        ]);
        expect(el).toHaveClass('event-calendar-time', { exact: true });
        expect(el).toHaveAttribute('tabindex', '-1');
        expect(el.scrollTop).toBe(0);
        expect(Array.from(el.children, child => child.className)).toEqual([
          ...(view === 'week' ? ['event-calendar-day-heads'] : []),
          'event-calendar-all-day',
          'event-calendar-time-body',
        ]);
        expect(tabStop(container)).toHaveAccessibleName(
          'Tuesday, October 20, 2026, 00:00'
        );
      }
    );

    it('does nothing with scrollToTime alone', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const plain = render(calendar()).container.innerHTML;
      const { container } = render(calendar({ scrollToTime: '08:00' }));
      expect(container.innerHTML).toBe(plain);
      render(calendar({ scrollToTime: 'eight' }));
      expect(warn).not.toHaveBeenCalled();
    });

    it('leaves the month view as it was with both', () => {
      const plain = render(calendar({ defaultView: 'month' })).container;
      const { container } = render(
        calendar({
          defaultView: 'month',
          maxHeight: 300,
          scrollToTime: '08:00',
        })
      );
      expect(container.innerHTML).toBe(plain.innerHTML);
    });
  });

  describe('maxHeight', () => {
    it.each([
      [300, '300px'],
      ['30rem', '30rem'],
    ])('caps the view at %s', (maxHeight, css) => {
      const { container } = render(calendar({ maxHeight }));
      expect(time(container)).toHaveClass('has-max-height');
      expect(time(container).style.maxHeight).toBe(css);
    });

    it('is a named region with a tab stop while it scrolls', () => {
      const { container } = render(calendar({ maxHeight: 300 }));
      const region = screen.getByRole('region', {
        name: 'Oct 18, 2026 – Oct 24, 2026',
      });
      expect(region).toBe(time(container));
      expect(region).toHaveAttribute('tabindex', '0');
    });

    it('is no region while everything fits', () => {
      size.hours = 100;
      const { container } = render(calendar({ maxHeight: 300 }));
      expect(screen.queryByRole('region')).toBeNull();
      expect(time(container)).toHaveAttribute('tabindex', '-1');
      expect(time(container)).not.toHaveAttribute('aria-label');
    });

    it('keeps focus as the cap is lifted with "none" and comes back', () => {
      const view = render(calendar({ maxHeight: 300 }));
      const el = time(view.container);
      act(() => tabStop(view.container).focus());
      const slot = document.activeElement;
      for (const maxHeight of ['none', 300]) {
        view.rerender(calendar({ maxHeight }));
        expect(time(view.container)).toBe(el);
        expect(document.activeElement).toBe(slot);
        expect(slot).toHaveAttribute('role', 'gridcell');
      }
    });

    it('is busy while the events load', () => {
      const { container } = render(calendar({ maxHeight: 300, loading: true }));
      expect(time(container)).toHaveAttribute('aria-busy', 'true');
    });

    it('renders on the server without scrolling or a region', () => {
      const html = renderToString(
        calendar({ maxHeight: 300, scrollToTime: '08:00' })
      );
      expect(html).toContain('max-height:300px');
      expect(html).not.toContain('role="region"');
    });

    it('takes a class prefix', () => {
      const { container } = render(
        <ConfigProvider classPrefix="bestax-">
          {calendar({ maxHeight: 300, scrollToTime: '08:00' })}
        </ConfigProvider>
      );
      expect(time(container)).toHaveClass(
        'bestax-event-calendar-time',
        'bestax-has-max-height'
      );
      expect(time(container).scrollTop).toBe(400);
    });

    it('works with no ResizeObserver', () => {
      vi.stubGlobal('ResizeObserver', undefined);
      const { container } = render(
        calendar({ maxHeight: 300, scrollToTime: '08:00' })
      );
      expect(time(container).scrollTop).toBe(400);
    });
  });

  describe('the rows above the hours', () => {
    it('says what they cover in each view', () => {
      const view = render(calendar({ maxHeight: 300, view: 'week' }));
      expect(stuck(time(view.container))).toEqual({
        heads: '60px',
        both: '90px',
        allDayScrolls: false,
      });
      view.rerender(calendar({ maxHeight: 300, view: 'day' }));
      expect(stuck(time(view.container))).toEqual({
        heads: '0px',
        both: '30px',
        allDayScrolls: false,
      });
    });

    it('lets the all-day row go past half of the height, and not at half', () => {
      const { container } = render(calendar({ maxHeight: 300 }));
      const el = time(container);
      const at = (allDay: number, view = 300) => {
        size.allDay = allDay;
        size.view = view;
        resize();
        const first = stuck(el);
        // The switch itself resizes nothing, so measuring again agrees.
        resize();
        expect(stuck(el)).toEqual(first);
        return first;
      };
      expect(at(90)).toEqual({
        heads: '60px',
        both: '150px',
        allDayScrolls: false,
      });
      expect(at(91)).toEqual({
        heads: '60px',
        both: '60px',
        allDayScrolls: true,
      });
      // The calendar's own height counts as much as the row's.
      expect(at(91, 302).allDayScrolls).toBe(false);
      expect(at(91, 300).allDayScrolls).toBe(true);
      expect(at(30).allDayScrolls).toBe(false);
    });

    it('stops measuring once the calendar goes', () => {
      const { unmount } = render(calendar({ maxHeight: 300 }));
      expect(observers).not.toHaveLength(0);
      unmount();
      expect(observers).toHaveLength(0);
    });
  });

  describe('scrollToTime', () => {
    it('opens at the top without it', () => {
      const { container } = render(calendar({ maxHeight: 300 }));
      expect(time(container).scrollTop).toBe(0);
    });

    it.each([
      ['08:00', {}, 400],
      ['08:30', {}, 425],
      // Outside the hours on show, the nearest one.
      ['06:00', { minTime: '08:00', maxTime: '20:00' }, 0],
      ['14:00', { minTime: '08:00', maxTime: '20:00' }, 600],
      ['22:00', { minTime: '08:00', maxTime: '20:00' }, 1200],
    ])('opens at %s', (scrollToTime, props, top) => {
      const { container } = render(
        calendar({ maxHeight: 300, scrollToTime, ...props })
      );
      expect(time(container).scrollTop).toBe(top);
    });

    it('goes past an all-day row that scrolls away', () => {
      size.allDay = 200;
      const { container } = render(
        calendar({ maxHeight: 300, scrollToTime: '08:00' })
      );
      expect(time(container).scrollTop).toBe(600);
    });

    it('stays at the same hour as the all-day row grows past the limit and back', () => {
      const { container } = render(
        calendar({ maxHeight: 300, scrollToTime: '08:00' })
      );
      const el = time(container);
      // Whether the row is kept, its height, and where 08:00 is.
      for (const [allDay, top] of [
        [90, 400],
        [200, 600],
        [260, 660],
        [30, 400],
      ]) {
        size.allDay = allDay;
        resize();
        expect(el.scrollTop).toBe(top);
      }
    });

    it('leaves a reader at the top, or in the all-day row, where they are', () => {
      const { container } = render(calendar({ maxHeight: 300 }));
      const el = time(container);
      size.allDay = 200;
      resize();
      expect(el.scrollTop).toBe(0);
      el.scrollTop = 50;
      size.allDay = 260;
      resize();
      expect(el.scrollTop).toBe(50);
    });

    it('warns about a time it cannot read and opens at the top', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { container } = render(
        calendar({ maxHeight: 300, scrollToTime: '8am' })
      );
      expect(time(container).scrollTop).toBe(0);
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('scrollToTime as "HH:mm"')
      );
    });

    it('keeps the place when the week changes, and opens again when the view does', () => {
      const { container } = render(
        calendar({ maxHeight: 300, scrollToTime: '08:00' })
      );
      time(container).scrollTop = 700;
      fireEvent.click(screen.getByRole('button', { name: 'Next week' }));
      expect(time(container).scrollTop).toBe(700);
      fireEvent.click(screen.getByRole('radio', { name: 'Day' }));
      expect(time(container).scrollTop).toBe(400);
      time(container).scrollTop = 700;
      fireEvent.click(screen.getByRole('button', { name: 'Next day' }));
      expect(time(container).scrollTop).toBe(700);
      fireEvent.click(screen.getByRole('radio', { name: 'Month' }));
      fireEvent.click(screen.getByRole('radio', { name: 'Week' }));
      expect(time(container).scrollTop).toBe(400);
    });

    it('does not move the view when it changes later', () => {
      const view = render(calendar({ maxHeight: 300, scrollToTime: '08:00' }));
      view.rerender(calendar({ maxHeight: 300, scrollToTime: '12:00' }));
      expect(time(view.container).scrollTop).toBe(400);
      expect(tabStop(view.container)).toHaveAccessibleName(/2026, 08:00/);
      // The next view to open reads it.
      fireEvent.click(screen.getByRole('radio', { name: 'Day' }));
      expect(time(view.container).scrollTop).toBe(600);
      expect(tabStop(view.container)).toHaveAccessibleName(/2026, 12:00/);
    });

    it('waits for a hidden calendar to show', () => {
      size.view = 0;
      const { container } = render(
        calendar({ maxHeight: 300, scrollToTime: '08:00' })
      );
      expect(time(container).scrollTop).toBe(0);
      size.view = 300;
      resize();
      expect(time(container).scrollTop).toBe(400);
      // Once only.
      time(container).scrollTop = 100;
      size.view = 0;
      resize();
      size.view = 300;
      resize();
      expect(time(container).scrollTop).toBe(100);
    });

    it.each([
      ['08:00', {}, '08:00'],
      ['08:45', {}, '08:30'],
      ['06:00', { minTime: '08:00' }, '08:00'],
      ['22:00', { maxTime: '20:00' }, '19:30'],
    ])('puts the slots’ tab stop at %s', (scrollToTime, props, slot) => {
      const { container } = render(
        calendar({ maxHeight: 300, scrollToTime, ...props })
      );
      expect(tabStop(container)).toHaveAccessibleName(
        `Tuesday, October 20, 2026, ${slot}`
      );
    });

    it('leaves a tab stop the reader has moved', () => {
      const { container } = render(
        calendar({ maxHeight: 300, scrollToTime: '08:00' })
      );
      act(() => tabStop(container).focus());
      fireEvent.keyDown(tabStop(container), { key: 'ArrowDown' });
      const moved = /October 20, 2026, 08:30/;
      expect(tabStop(container)).toHaveAccessibleName(moved);
      expect(tabStop(container)).toHaveFocus();
      fireEvent.click(screen.getByRole('radio', { name: 'Day' }));
      expect(tabStop(container)).toHaveAccessibleName(moved);
    });
  });
});
