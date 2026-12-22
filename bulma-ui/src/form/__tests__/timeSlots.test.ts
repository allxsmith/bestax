import {
  getTimeSlots,
  secondsOfDay,
  slotString,
} from '../_pickerInternals/timeSlots';

describe('secondsOfDay', () => {
  it('reads HH:mm and HH:mm:ss strings', () => {
    expect(secondsOfDay('00:00')).toBe(0);
    expect(secondsOfDay('09:30')).toBe(9 * 3600 + 30 * 60);
    expect(secondsOfDay('9:30')).toBe(9 * 3600 + 30 * 60);
    expect(secondsOfDay('23:59:59')).toBe(86399);
  });

  it("reads a Date's time of day, whatever its date", () => {
    expect(secondsOfDay(new Date(1999, 5, 4, 13, 5, 7))).toBe(
      13 * 3600 + 5 * 60 + 7
    );
  });

  it('gives null for what is not a time', () => {
    expect(secondsOfDay('')).toBeNull();
    expect(secondsOfDay('noon')).toBeNull();
    expect(secondsOfDay('24:00')).toBeNull();
    expect(secondsOfDay('12:60')).toBeNull();
    expect(secondsOfDay('12:00:60')).toBeNull();
    expect(secondsOfDay('12:0')).toBeNull();
    expect(secondsOfDay(new Date(NaN))).toBeNull();
  });
});

describe('slotString', () => {
  it('writes the 24-hour time, with seconds when asked', () => {
    expect(slotString(9 * 3600 + 5 * 60 + 7, false)).toBe('09:05');
    expect(slotString(9 * 3600 + 5 * 60 + 7, true)).toBe('09:05:07');
    expect(slotString(0, false)).toBe('00:00');
  });
});

describe('getTimeSlots', () => {
  it('steps from min to max, both included when the steps land on max', () => {
    expect(getTimeSlots({ min: '09:00', max: '11:00', step: 30 })).toEqual([
      '09:00',
      '09:30',
      '10:00',
      '10:30',
      '11:00',
    ]);
  });

  it('stops before a max the steps do not land on', () => {
    expect(getTimeSlots({ min: '09:00', max: '10:15', step: 45 })).toEqual([
      '09:00',
      '09:45',
    ]);
  });

  it('covers the whole day every half hour by default', () => {
    const slots = getTimeSlots();
    expect(slots).toHaveLength(48);
    expect(slots[0]).toBe('00:00');
    expect(slots[47]).toBe('23:30');
  });

  it('takes Dates, reading only the time of day', () => {
    expect(
      getTimeSlots({
        min: new Date(2020, 0, 1, 8, 0),
        max: new Date(1990, 5, 5, 9, 0),
        step: 60,
      })
    ).toEqual(['08:00', '09:00']);
  });

  it('writes seconds for every slot once one is off the minute', () => {
    expect(getTimeSlots({ min: '09:00', max: '09:01', step: 0.5 })).toEqual([
      '09:00:00',
      '09:00:30',
      '09:01:00',
    ]);
    expect(getTimeSlots({ min: '09:00:15', max: '09:02', step: 1 })).toEqual([
      '09:00:15',
      '09:01:15',
    ]);
  });

  it('gives no slots for a step that would never advance', () => {
    expect(getTimeSlots({ step: 0 })).toEqual([]);
    expect(getTimeSlots({ step: -30 })).toEqual([]);
    expect(getTimeSlots({ step: NaN })).toEqual([]);
    expect(getTimeSlots({ step: 0.001 })).toEqual([]);
  });

  it('gives no slots when min or max is not a time, or max is before min', () => {
    expect(getTimeSlots({ min: 'soon' })).toEqual([]);
    expect(getTimeSlots({ max: 'later' })).toEqual([]);
    expect(getTimeSlots({ min: '12:00', max: '09:00' })).toEqual([]);
  });
});
