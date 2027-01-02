import {
  DAY_MINUTES,
  dayNumber,
  fitRow,
  layoutDay,
  layoutRow,
  parseTimeOfDay,
  placeEvents,
  shiftPeriod,
  startOfWeek,
  viewDays,
  wallMinutes,
  type EventCalendarEvent,
} from '../eventCalendarLayout';

const event = (
  id: string,
  start: Date,
  end: Date,
  extra: Partial<EventCalendarEvent> = {}
): EventCalendarEvent => ({ id, title: id, start, end, ...extra });

describe('eventCalendarLayout', () => {
  describe('dayNumber', () => {
    it('is the same all day and one more the next day', () => {
      const morning = dayNumber(new Date(2026, 9, 20, 0, 0));
      expect(dayNumber(new Date(2026, 9, 20, 23, 59, 59, 999))).toBe(morning);
      expect(dayNumber(new Date(2026, 9, 21))).toBe(morning + 1);
    });

    it('counts across a month and a year', () => {
      expect(
        dayNumber(new Date(2027, 0, 1)) - dayNumber(new Date(2026, 11, 31))
      ).toBe(1);
      expect(
        dayNumber(new Date(2026, 2, 1)) - dayNumber(new Date(2026, 1, 1))
      ).toBe(28);
    });

    it('keeps a year below 100 as given', () => {
      const first = new Date(2000, 0, 1);
      first.setFullYear(50, 0, 1);
      const second = new Date(2000, 0, 1);
      second.setFullYear(50, 0, 2);
      expect(dayNumber(second) - dayNumber(first)).toBe(1);
      expect(dayNumber(first)).toBeLessThan(dayNumber(new Date(1900, 0, 1)));
    });
  });

  it('reads the minutes a wall clock shows', () => {
    expect(wallMinutes(new Date(2026, 9, 20, 9, 30, 45))).toBe(570);
  });

  describe('startOfWeek', () => {
    it('goes back to the first day of the week, at midnight', () => {
      // 20 October 2026 is a Tuesday.
      const tuesday = new Date(2026, 9, 20, 15);
      expect(startOfWeek(tuesday, 0)).toEqual(new Date(2026, 9, 18));
      expect(startOfWeek(tuesday, 1)).toEqual(new Date(2026, 9, 19));
      expect(startOfWeek(tuesday, 3)).toEqual(new Date(2026, 9, 14));
      expect(startOfWeek(tuesday, 2)).toEqual(new Date(2026, 9, 20));
    });
  });

  describe('viewDays', () => {
    it('gives the six weeks of a month', () => {
      const days = viewDays('month', new Date(2026, 9, 20), 0);
      expect(days).toHaveLength(42);
      expect(days[0]).toEqual(new Date(2026, 8, 27));
      expect(days[41]).toEqual(new Date(2026, 10, 7));
    });

    it('gives the seven days of a week', () => {
      const days = viewDays('week', new Date(2026, 9, 20, 13), 1);
      expect(days).toHaveLength(7);
      expect(days[0]).toEqual(new Date(2026, 9, 19));
      expect(days[6]).toEqual(new Date(2026, 9, 25));
    });

    it('gives the day itself, at midnight', () => {
      expect(viewDays('day', new Date(2026, 9, 20, 13), 0)).toEqual([
        new Date(2026, 9, 20),
      ]);
    });
  });

  describe('shiftPeriod', () => {
    it('moves by a month, a week or a day', () => {
      const date = new Date(2026, 9, 31, 13);
      // 31 October has no 31 November to land on.
      expect(shiftPeriod('month', date, 1)).toEqual(new Date(2026, 10, 30));
      expect(shiftPeriod('month', date, -1)).toEqual(new Date(2026, 8, 30));
      expect(shiftPeriod('week', date, 1)).toEqual(new Date(2026, 10, 7));
      expect(shiftPeriod('week', date, -2)).toEqual(new Date(2026, 9, 17));
      expect(shiftPeriod('day', date, 1)).toEqual(new Date(2026, 10, 1));
      expect(shiftPeriod('day', date, -1)).toEqual(new Date(2026, 9, 30));
    });
  });

  describe('parseTimeOfDay', () => {
    it('reads HH:mm as minutes', () => {
      expect(parseTimeOfDay('00:00')).toBe(0);
      expect(parseTimeOfDay('8:30')).toBe(510);
      expect(parseTimeOfDay('18:05')).toBe(1085);
      expect(parseTimeOfDay('24:00')).toBe(DAY_MINUTES);
    });

    it('refuses anything else', () => {
      expect(parseTimeOfDay(undefined)).toBeNull();
      expect(parseTimeOfDay('')).toBeNull();
      expect(parseTimeOfDay('9')).toBeNull();
      expect(parseTimeOfDay('09:60')).toBeNull();
      expect(parseTimeOfDay('24:30')).toBeNull();
      expect(parseTimeOfDay('25:00')).toBeNull();
      expect(parseTimeOfDay('9am')).toBeNull();
      expect(parseTimeOfDay('09:00:00')).toBeNull();
    });
  });

  describe('placeEvents', () => {
    it('puts a timed event on the day it falls on', () => {
      const [placed] = placeEvents([
        event('a', new Date(2026, 9, 20, 9), new Date(2026, 9, 20, 10)),
      ]);
      expect(placed.firstDay).toBe(dayNumber(new Date(2026, 9, 20)));
      expect(placed.lastDay).toBe(placed.firstDay);
      expect(placed.isBar).toBe(false);
      expect(placed.inAllDayRow).toBe(false);
    });

    it('leaves a timed event that ends at midnight off the day that starts then', () => {
      const [placed] = placeEvents([
        event('a', new Date(2026, 9, 20, 22), new Date(2026, 9, 21)),
      ]);
      expect(placed.lastDay).toBe(placed.firstDay);
      expect(placed.isBar).toBe(false);
    });

    it('keeps the last day of a timed event that ends a second past midnight', () => {
      const [placed] = placeEvents([
        event('a', new Date(2026, 9, 20, 22), new Date(2026, 9, 21, 0, 0, 1)),
      ]);
      expect(placed.lastDay).toBe(placed.firstDay + 1);
    });

    it('draws a timed event that crosses midnight as a bar, on the time grid', () => {
      const [placed] = placeEvents([
        event('a', new Date(2026, 9, 20, 22), new Date(2026, 9, 21, 2)),
      ]);
      expect(placed.lastDay).toBe(placed.firstDay + 1);
      expect(placed.isBar).toBe(true);
      expect(placed.inAllDayRow).toBe(false);
    });

    it('puts a timed event a day long or more in the all-day row', () => {
      const [placed] = placeEvents([
        event('a', new Date(2026, 9, 20, 9), new Date(2026, 9, 21, 9)),
      ]);
      expect(placed.inAllDayRow).toBe(true);
    });

    it('runs an all-day event through the day it ends on', () => {
      const [one, three, midnight] = placeEvents([
        event('one', new Date(2026, 9, 20), new Date(2026, 9, 20), {
          allDay: true,
        }),
        event('three', new Date(2026, 9, 20, 9), new Date(2026, 9, 22, 17), {
          allDay: true,
        }),
        // Midnight is still the day it's on, for an all-day event.
        event('midnight', new Date(2026, 9, 20), new Date(2026, 9, 21), {
          allDay: true,
        }),
      ]);
      expect(one.lastDay - one.firstDay).toBe(0);
      expect(one.isBar).toBe(true);
      expect(one.inAllDayRow).toBe(true);
      expect(three.lastDay - three.firstDay).toBe(2);
      expect(midnight.lastDay - midnight.firstDay).toBe(1);
    });

    it('reads an end before the start as the start', () => {
      const start = new Date(2026, 9, 20, 9);
      const [placed] = placeEvents([
        event('a', start, new Date(2026, 9, 19, 9)),
      ]);
      expect(placed.end).toBe(start);
      expect(placed.lastDay).toBe(placed.firstDay);
    });

    it('leaves out an event with an invalid date and reports it', () => {
      const onInvalid = vi.fn();
      const bad = event('bad', new Date(NaN), new Date(2026, 9, 20));
      const worse = event(
        'worse',
        new Date(2026, 9, 20),
        '2026-10-21' as unknown as Date
      );
      const good = event('good', new Date(2026, 9, 20), new Date(2026, 9, 20));
      const placed = placeEvents([bad, worse, good], onInvalid);
      expect(placed.map(item => item.event.id)).toEqual(['good']);
      expect(onInvalid).toHaveBeenCalledTimes(2);
      expect(onInvalid).toHaveBeenCalledWith(bad);
      // And with no listener it only leaves them out.
      expect(placeEvents([bad, good])).toHaveLength(1);
    });
  });

  describe('layoutRow', () => {
    const sunday = dayNumber(new Date(2026, 9, 18));
    const day = (offset: number, hours = 0) =>
      new Date(2026, 9, 18 + offset, hours);

    it('clips an event to the row and says where it goes on', () => {
      const segments = layoutRow(
        placeEvents([
          event('before', day(-2), day(1), { allDay: true }),
          event('after', day(5), day(9), { allDay: true }),
          event('inside', day(2), day(3), { allDay: true }),
          event('elsewhere', day(7), day(8), { allDay: true }),
          event('earlier', day(-3), day(-1), { allDay: true }),
        ]),
        sunday,
        7
      );
      const byId = Object.fromEntries(
        segments.map(segment => [segment.placed.event.id, segment])
      );
      expect(Object.keys(byId).sort()).toEqual(['after', 'before', 'inside']);
      expect(byId.before).toMatchObject({
        col: 0,
        span: 2,
        startsBefore: true,
        endsAfter: false,
      });
      expect(byId.after).toMatchObject({
        col: 5,
        span: 2,
        startsBefore: false,
        endsAfter: true,
      });
      expect(byId.inside).toMatchObject({
        col: 2,
        span: 2,
        startsBefore: false,
        endsAfter: false,
      });
    });

    it('gives events that share a day a lane each, and reuses a lane once it is free', () => {
      const segments = layoutRow(
        placeEvents([
          event('a', day(0), day(2), { allDay: true }),
          event('b', day(1), day(3), { allDay: true }),
          event('c', day(3), day(4), { allDay: true }),
          event('d', day(4), day(4), { allDay: true }),
        ]),
        sunday,
        7
      );
      const lanes = Object.fromEntries(
        segments.map(segment => [segment.placed.event.id, segment.lane])
      );
      // c follows a on the first lane. b is still on the second through
      // day 3, so d takes it on day 4.
      expect(lanes).toEqual({ a: 0, b: 1, c: 0, d: 1 });
    });

    it('puts bars above timed events, and those in the order they start', () => {
      const segments = layoutRow(
        placeEvents([
          event('late', day(2, 15), day(2, 16)),
          event('early', day(2, 9), day(2, 10)),
          event('bar', day(2), day(4), { allDay: true }),
          event('long', day(1), day(5), { allDay: true }),
        ]),
        sunday,
        7
      );
      expect(segments.map(segment => segment.placed.event.id)).toEqual([
        'long',
        'bar',
        'early',
        'late',
      ]);
      expect(segments.map(segment => segment.lane)).toEqual([0, 1, 2, 3]);
    });

    it('starts the longer of two bars that begin together first', () => {
      const segments = layoutRow(
        placeEvents([
          event('short', day(1), day(1), { allDay: true }),
          event('long', day(1), day(3), { allDay: true }),
        ]),
        sunday,
        7
      );
      expect(segments.map(segment => segment.placed.event.id)).toEqual([
        'long',
        'short',
      ]);
    });

    it('lays out a row of one day', () => {
      const segments = layoutRow(
        placeEvents([event('a', day(-1), day(1), { allDay: true })]),
        sunday,
        1
      );
      expect(segments[0]).toMatchObject({
        col: 0,
        span: 1,
        startsBefore: true,
        endsAfter: true,
      });
    });
  });

  describe('fitRow', () => {
    const sunday = dayNumber(new Date(2026, 9, 18));
    const day = (offset: number, hours = 0) =>
      new Date(2026, 9, 18 + offset, hours);
    const allDay = { allDay: true };
    const fit = (events: EventCalendarEvent[], maxLanes: number) =>
      fitRow(placeEvents(events), sunday, 7, maxLanes);
    const crowded = [
      event('a', day(1), day(2), allDay),
      event('b', day(1), day(2), allDay),
      event('c', day(1), day(2), allDay),
      // Tuesday to Friday: Tuesday is full, the days after it are empty.
      event('late', day(2), day(5), allDay),
    ];

    it('is layoutRow when the lanes are enough', () => {
      const { segments, hidden } = fit(crowded, Infinity);
      expect(segments).toEqual(layoutRow(placeEvents(crowded), sunday, 7));
      expect(hidden).toEqual([0, 0, 0, 0, 0, 0, 0]);
    });

    it('draws an event with no lane on a crowded day on the days that have room', () => {
      const { segments, hidden } = fit(crowded, 3);
      // Hidden on Tuesday only, not on the three empty days after it.
      expect(hidden).toEqual([0, 0, 1, 0, 0, 0, 0]);
      const late = segments.filter(s => s.placed.event.id === 'late');
      expect(late).toHaveLength(1);
      expect(late[0]).toMatchObject({
        col: 3,
        span: 3,
        lane: 0,
        startsBefore: true,
        endsAfter: false,
      });
      expect(segments.every(s => s.lane < 3)).toBe(true);
    });

    it('draws what it can of an event as one piece, from its first day with room to its end', () => {
      const { segments, hidden } = fit(
        [
          // Lane 0 from Sunday to Thursday, lane 1 from Monday to Wednesday.
          event('q', day(0), day(4), allDay),
          event('r', day(1), day(3), allDay),
          event('long', day(2), day(5), allDay),
        ],
        2
      );
      expect(hidden).toEqual([0, 0, 1, 1, 0, 0, 0]);
      // Lane 0 frees up on Friday, and it stays on lane 1 all the same.
      const long = segments.filter(s => s.placed.event.id === 'long');
      expect(long).toHaveLength(1);
      expect(long[0]).toMatchObject({
        col: 4,
        span: 2,
        lane: 1,
        startsBefore: true,
        endsAfter: false,
      });
    });

    it('never overlaps two events, and hides one only on a day that is full', () => {
      // The same rows on every run. It's Mulberry32, by Tommy Ettinger (2017),
      // dedicated to the public domain under
      // CC0 1.0: https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
      let seed = 2908;
      const random = () => {
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      for (let round = 0; round < 200; round += 1) {
        const maxLanes = 1 + Math.floor(random() * 4);
        const events = Array.from(
          { length: 2 + Math.floor(random() * 12) },
          (_, n) => {
            const from = Math.floor(random() * 9) - 1;
            const length = Math.floor(random() * 5);
            return random() < 0.7
              ? event(`e${n}`, day(from), day(from + length), allDay)
              : event(`e${n}`, day(from, 9), day(from, 10));
          }
        );
        const placed = placeEvents(events);
        const { segments, hidden } = fitRow(placed, sunday, 7, maxLanes);
        for (let col = 0; col < 7; col += 1) {
          const here = segments.filter(
            s => s.col <= col && col < s.col + s.span
          );
          const lanes = here.map(s => s.lane);
          expect(new Set(lanes).size).toBe(lanes.length);
          expect(Math.max(-1, ...lanes)).toBeLessThan(maxLanes);
          const covering = placed.filter(
            item =>
              item.firstDay <= sunday + col && sunday + col <= item.lastDay
          );
          expect(here.length + hidden[col]).toBe(covering.length);
          if (hidden[col]) expect(here).toHaveLength(maxLanes);
        }
      }
    });

    it('keeps what the row itself says about an event that goes past it', () => {
      const { segments, hidden } = fit(
        [
          event('a', day(4), day(5), allDay),
          event('b', day(5), day(9), allDay),
        ],
        1
      );
      expect(hidden).toEqual([0, 0, 0, 0, 0, 1, 0]);
      const b = segments.find(s => s.placed.event.id === 'b')!;
      expect(b).toMatchObject({
        col: 6,
        span: 1,
        startsBefore: true,
        endsAfter: true,
      });
    });

    it('hides everything with no lanes at all', () => {
      const { segments, hidden } = fit(crowded, 0);
      expect(segments).toEqual([]);
      expect(hidden).toEqual([0, 3, 4, 1, 1, 1, 0]);
    });
  });

  describe('layoutDay', () => {
    const tuesday = new Date(2026, 9, 20);
    const at = (hours: number, minutes = 0, dayOffset = 0) =>
      new Date(2026, 9, 20 + dayOffset, hours, minutes);
    const layout = (
      events: EventCalendarEvent[],
      min = 0,
      max = DAY_MINUTES,
      minDuration = 15
    ) => layoutDay(placeEvents(events), tuesday, min, max, minDuration);

    it('places an event by its start and its length', () => {
      const [block] = layout([event('a', at(6), at(12))]);
      expect(block.top).toBeCloseTo(0.25);
      expect(block.height).toBeCloseTo(0.25);
      expect(block).toMatchObject({
        column: 0,
        columns: 1,
        startsBefore: false,
        endsAfter: false,
      });
    });

    it('measures from the first hour on show', () => {
      const [block] = layout([event('a', at(10), at(11))], 480, 1080);
      expect(block.top).toBeCloseTo(0.2);
      expect(block.height).toBeCloseTo(0.1);
    });

    it('cuts an event off at the hours on show', () => {
      const blocks = layout(
        [event('early', at(6), at(9)), event('late', at(17), at(20))],
        480,
        1080
      );
      expect(blocks[0]).toMatchObject({ startsBefore: true, endsAfter: false });
      expect(blocks[0].top).toBe(0);
      expect(blocks[0].height).toBeCloseTo(0.1);
      expect(blocks[1]).toMatchObject({ startsBefore: false, endsAfter: true });
      expect(blocks[1].top + blocks[1].height).toBeCloseTo(1);
    });

    it('leaves out an event outside the hours on show, another day or the all-day row', () => {
      expect(
        layout(
          [
            event('dawn', at(5), at(7)),
            event('night', at(19), at(21)),
            event('yesterday', at(9, 0, -1), at(10, 0, -1)),
            event('tomorrow', at(9, 0, 1), at(10, 0, 1)),
            event('all-day', at(9), at(10), { allDay: true }),
            event('long', at(9, 0, -1), at(9, 0, 1)),
          ],
          480,
          1080
        )
      ).toEqual([]);
    });

    it('splits an event that crosses midnight between its two days', () => {
      const placed = placeEvents([event('a', at(22), at(2, 0, 1))]);
      const [first] = layoutDay(placed, tuesday, 0, DAY_MINUTES, 15);
      expect(first.top).toBeCloseTo(22 / 24);
      expect(first.height).toBeCloseTo(2 / 24);
      expect(first).toMatchObject({ startsBefore: false, endsAfter: true });
      const [second] = layoutDay(
        placed,
        new Date(2026, 9, 21),
        0,
        DAY_MINUTES,
        15
      );
      expect(second.top).toBe(0);
      expect(second.height).toBeCloseTo(2 / 24);
      expect(second).toMatchObject({ startsBefore: true, endsAfter: false });
    });

    it('runs an event that ends at midnight to the foot of its day', () => {
      const [block] = layout([event('a', at(22), at(0, 0, 1))]);
      expect(block.top + block.height).toBeCloseTo(1);
      // It's over at midnight, so nothing of it is on the next day.
      expect(block.endsAfter).toBe(false);
      const [crossing] = layout([event('b', at(22), at(0, 1, 1))]);
      expect(crossing.endsAfter).toBe(true);
    });

    it('draws nothing for a short event that was over before the hours on show', () => {
      // Without the check, the shortest block would reach past 8:00.
      expect(layout([event('a', at(7, 50), at(7, 55))], 480, 1080, 15)).toEqual(
        []
      );
      expect(layout([event('b', at(7, 50), at(8))], 480, 1080, 15)).toEqual([]);
      expect(layout([event('c', at(18), at(18, 5))], 480, 1080, 15)).toEqual(
        []
      );
    });

    it('gives one that runs into the hours on show the shortest block from their start', () => {
      const [block] = layout([event('a', at(7, 50), at(8, 5))], 480, 1080, 15);
      expect(block.top).toBe(0);
      expect(block.height).toBeCloseTo(15 / 600);
      expect(block.startsBefore).toBe(true);
      // One with no length right at the start still has a block.
      const [zero] = layout([event('b', at(8), at(8))], 480, 1080, 15);
      expect(zero.top).toBe(0);
      expect(zero.height).toBeCloseTo(15 / 600);
      expect(zero.startsBefore).toBe(false);
    });

    it('lays an event with no length out as long as the minimum', () => {
      const [block] = layout([event('a', at(12), at(12))], 0, DAY_MINUTES, 30);
      expect(block.height).toBeCloseTo(30 / DAY_MINUTES);
      // Up against the end of the day, it's cut off there.
      const [last] = layout(
        [event('b', at(23, 50), at(23, 50))],
        0,
        DAY_MINUTES,
        30
      );
      expect(last.top + last.height).toBeCloseTo(1);
    });

    it('puts overlapping events side by side', () => {
      const blocks = layout([
        event('a', at(9), at(11)),
        event('b', at(10), at(12)),
        event('c', at(11), at(12)),
        event('d', at(14), at(15)),
      ]);
      const byId = Object.fromEntries(
        blocks.map(block => [
          block.placed.event.id,
          [block.column, block.columns],
        ])
      );
      // a and b overlap. c starts as a ends, so it takes a's column, and all
      // three are one group, two columns wide. d is on its own.
      expect(byId).toEqual({ a: [0, 2], b: [1, 2], c: [0, 2], d: [0, 1] });
    });

    it('starts the longer of two events that begin together first', () => {
      const blocks = layout([
        event('short', at(9), at(10)),
        event('long', at(9), at(12)),
        event('third', at(9, 30), at(10)),
      ]);
      expect(blocks.map(block => block.placed.event.id)).toEqual([
        'long',
        'short',
        'third',
      ]);
      expect(blocks.map(block => block.column)).toEqual([0, 1, 2]);
      expect(blocks.every(block => block.columns === 3)).toBe(true);
    });
  });

  // A day the clocks change on is 23 or 25 hours long. These run in a zone
  // that has such days, and check the zone took, so they can't pass by
  // running where every day is 24 hours.
  describe('on a day the clocks change', () => {
    const zone = process.env.TZ;
    beforeAll(() => {
      process.env.TZ = 'America/New_York';
    });
    afterAll(() => {
      if (zone === undefined) delete process.env.TZ;
      else process.env.TZ = zone;
    });

    const hoursIn = (day: Date) =>
      (new Date(
        day.getFullYear(),
        day.getMonth(),
        day.getDate() + 1
      ).getTime() -
        day.getTime()) /
      3600000;

    // 8 March 2026: 2:00 jumps to 3:00. 1 November 2026: 2:00 falls to 1:00.
    const spring = () => new Date(2026, 2, 8);
    const fall = () => new Date(2026, 10, 1);

    it('runs in a zone with a 23-hour and a 25-hour day', () => {
      expect(hoursIn(spring())).toBe(23);
      expect(hoursIn(fall())).toBe(25);
    });

    it.each([
      ['the 23-hour day', spring],
      ['the 25-hour day', fall],
    ])('places 9:00 at 9:00 on %s', (_name, day) => {
      const d = day();
      const nine = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 9);
      const ten = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 10);
      const [block] = layoutDay(
        placeEvents([event('a', nine, ten)]),
        d,
        0,
        DAY_MINUTES,
        15
      );
      // Counting milliseconds from midnight would give 8/23 and 10/25.
      expect(block.top).toBeCloseTo(9 / 24, 10);
      expect(block.height).toBeCloseTo(1 / 24, 10);
    });

    it('reads the current time off the wall clock on both days', () => {
      expect(wallMinutes(new Date(2026, 2, 8, 15, 30))).toBe(930);
      expect(wallMinutes(new Date(2026, 10, 1, 15, 30))).toBe(930);
    });

    it('counts the days of an event across a change, whatever their length', () => {
      // Saturday to Monday over the 23-hour Sunday: 71 hours, three days.
      const [short] = placeEvents([
        event('a', new Date(2026, 2, 7), new Date(2026, 2, 9), {
          allDay: true,
        }),
      ]);
      expect(short.lastDay - short.firstDay).toBe(2);
      const [long] = placeEvents([
        event('b', new Date(2026, 9, 31), new Date(2026, 10, 2), {
          allDay: true,
        }),
      ]);
      expect(long.lastDay - long.firstDay).toBe(2);
      const [segment] = layoutRow([short], dayNumber(new Date(2026, 2, 8)), 7);
      expect(segment).toMatchObject({ col: 0, span: 2, startsBefore: true });
    });

    it('gives the weeks and the days around a change whole days', () => {
      const week = viewDays('week', new Date(2026, 2, 10), 0);
      expect(week.map(d => [d.getDate(), d.getHours()])).toEqual([
        [8, 0],
        [9, 0],
        [10, 0],
        [11, 0],
        [12, 0],
        [13, 0],
        [14, 0],
      ]);
      expect(shiftPeriod('day', new Date(2026, 10, 1, 12), 1)).toEqual(
        new Date(2026, 10, 2)
      );
    });

    it('lays an event that ends before it starts on the wall clock out at its start', () => {
      // 1:30 before the clocks fall back, to 1:15 after: 45 minutes that the
      // wall clock reads backwards.
      const start = new Date(2026, 10, 1, 1, 30);
      const end = new Date(start.getTime() + 45 * 60000);
      expect(wallMinutes(end)).toBe(75);
      const [block] = layoutDay(
        placeEvents([event('a', start, end)]),
        fall(),
        0,
        DAY_MINUTES,
        15
      );
      expect(block.top).toBeCloseTo(90 / DAY_MINUTES, 10);
      expect(block.height).toBeCloseTo(15 / DAY_MINUTES, 10);
    });
  });

  // In some zones the clocks go forward at midnight, so that day starts at
  // 1:00. These check the zone took the same way.
  describe('where the clocks go forward at midnight', () => {
    const zone = process.env.TZ;
    beforeAll(() => {
      process.env.TZ = 'America/Santiago';
    });
    afterAll(() => {
      if (zone === undefined) delete process.env.TZ;
      else process.env.TZ = zone;
    });

    it('starts that day at 1:00 and every day after it at midnight', () => {
      // Sunday the 6th of September 2026 has no midnight in Chile.
      expect(new Date(2026, 8, 6).getHours()).toBe(1);
      const week = viewDays('week', new Date(2026, 8, 9), 0);
      expect(week.map(d => [d.getDate(), d.getHours()])).toEqual([
        [6, 1],
        [7, 0],
        [8, 0],
        [9, 0],
        [10, 0],
        [11, 0],
        [12, 0],
      ]);
      expect(startOfWeek(new Date(2026, 8, 9), 0)).toEqual(
        new Date(2026, 8, 6)
      );
      // The month's grid has the day in its second week.
      const month = viewDays('month', new Date(2026, 8, 15), 0);
      expect(month.filter(d => d.getHours() !== 0)).toEqual([
        new Date(2026, 8, 6),
      ]);
      expect(new Set(month.map(dayNumber)).size).toBe(42);
    });
  });
});
