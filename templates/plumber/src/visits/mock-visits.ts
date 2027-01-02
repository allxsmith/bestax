import { FIRST_PICK } from '../prices.ts';
import { TimeGone, type Slot, type Visit, type Visits } from './types.ts';

/** The demo's visit, at /visit/posy, already booked for this afternoon. */
const DEMO_VISIT = 'posy';
/** Somebody always takes this one first, so that can be seen. */
const TAKEN_FIRST = '15-10-kit';

const march = (day: number, hour: number, minute = 0) =>
  new Date(2027, 2, day, hour, minute);
const slot = (
  day: number,
  from: number,
  to: number,
  plumber: string
): Slot => ({
  id: `${day}-${from}-${plumber}`,
  start: march(day, from),
  end: march(day, to),
  plumber,
});

const pause = (ms: number) => new Promise(done => setTimeout(done, ms));

/** A diary in the page's memory. Nothing is sent, and a reload starts it over. */
export function createMockVisits(): Visits {
  // The times with room left. A plumber makes a few calls in each, so one can
  // be free and have a visit in it, and a visit that moves leaves its room.
  let free = [
    slot(11, 15, 17, 'odile'),
    slot(12, 8, 10, 'kit'),
    slot(12, 13, 15, 'odile'),
    slot(12, 15, 17, 'kit'),
    slot(15, 8, 10, 'odile'),
    slot(15, 10, 12, 'kit'),
    slot(15, 13, 15, 'kit'),
  ];
  const booked = new Map<string, Visit>([
    [
      DEMO_VISIT,
      {
        id: DEMO_VISIT,
        slot: slot(11, 15, 17, 'odile'),
        jobs: FIRST_PICK,
        name: 'Posy Marchbank',
        phone: '555-0178',
        address: '14 Tallow Street',
        town: 'Harrowmede',
        note: '',
      },
    ],
  ]);

  /** Takes a time out of the diary, or says that it's gone. */
  const take = (id: string) => {
    const taken = free.find(each => each.id === id);
    free = free.filter(each => each.id !== id);
    if (!taken || id === TAKEN_FIRST) throw new TimeGone();
    return taken;
  };

  return {
    async times() {
      await pause(300);
      return free;
    },
    async book({ slotId, ...request }) {
      await pause(700);
      const visit = {
        ...request,
        id: `visit-${booked.size}`,
        slot: take(slotId),
      };
      booked.set(visit.id, visit);
      return visit;
    },
    async change(id, slotId) {
      await pause(700);
      const visit = booked.get(id);
      if (!visit) throw new Error('There’s no visit by that name.');
      const moved = { ...visit, slot: take(slotId) };
      free = [
        ...free.filter(each => each.id !== visit.slot.id),
        visit.slot,
      ].sort((a, b) => +a.start - +b.start);
      booked.set(id, moved);
      return moved;
    },
    async find(id) {
      await pause(200);
      return booked.get(id) ?? null;
    },
    async where(id) {
      await pause(200);
      const visit = booked.get(id);
      // The demo's only round is this afternoon's.
      if (!visit || visit.slot.start.getDate() !== 11) return null;
      return {
        at: march(11, 15, 10),
        stops: [
          {
            id: 'first',
            time: march(11, 14, 10),
            place: 'Nether Cope',
            note: 'Finished',
            state: 'done',
          },
          {
            id: 'second',
            time: march(11, 15, 10),
            place: 'Harrowmede, the top end',
            note: 'She’s here now',
            state: 'here',
          },
          {
            id: 'third',
            time: march(11, 15, 35),
            place: 'Harrowmede, the mill',
            note: 'A quick one',
            state: 'next',
          },
          {
            id: 'you',
            time: march(11, 15, 50),
            place: `You, ${visit.address}`,
            note: '',
            state: 'you',
          },
        ],
      };
    },
  };
}
