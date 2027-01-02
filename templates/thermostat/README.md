# Thawmark

A thermostat's app, for an invented house, built with [bestax](https://bestax.io), React components for
Bulma v1. Its first page is the thermostat: what the room reads, a target with up and down, and how long
to keep it there. Beside it is the day on a roll of paper, the way a recorder's pens once drew it, and
under it a board of cards to arrange, which you can add to with one file.

- **Now:** the target, holds, the system and the fan, each room, and the board.
- **The roll:** a day, a week or a month of inside, outside and target on one strip, with the hours the
  heat ran along its foot. Point at it, or use the arrow keys, to read a moment, and write on it.
- **Energy:** what the month has cost, where the difference came from, and what the weather did to it.
- **Schedule:** the week in blocks. Press one to change it or drag its edge, copy a day, or set a time away.
- **Settings:** the limits, the reminders, °F or °C, and the rooms.

The house and every figure are made up. It's always 7:40 PM on the same Tuesday in January. What you
change stays in the browser.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev thermostat`, which writes the project out with its
blocks, installs it and starts it.

## Connect a real thermostat

The app talks to one object, the `Thermostat` in `src/stat/types.ts`, and the demo's is
`src/stat/demoThermostat.ts`. Here is one over HTTP, for a server that answers with the same shapes as
JSON:

```ts
// src/stat/httpThermostat.ts
import type { Change, DayUse, House, Reading, Thermostat } from './types';

/** Dates travel as text, so each one is made a date again. */
const DATES = ['at', 'since', 'until', 'from', 'date'];
const withDates = (key: string, value: unknown) =>
  DATES.includes(key) && typeof value === 'string' ? new Date(value) : value;

export function httpThermostat(url: string): Thermostat {
  const ask = async <T>(path: string, change?: Change): Promise<T> => {
    const answer = await fetch(`${url}/${path}`, {
      method: change ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json' },
      body: change && JSON.stringify(change),
    });
    if (!answer.ok) throw new Error('The thermostat didn’t answer.');
    const text = await answer.text();
    return text ? JSON.parse(text, withDates) : undefined;
  };
  const between = (from: Date, to: Date) =>
    `from=${from.toISOString()}&to=${to.toISOString()}`;

  return {
    now: () => new Date(),
    read: () => ask<House>('house'),
    watch: onChange => {
      const timer = setInterval(
        // One that fails is asked again the next time round.
        () => void ask<House>('house').then(onChange, () => undefined),
        30_000
      );
      return () => clearInterval(timer);
    },
    send: change => ask('house', change),
    readings: (roomId, from, to) =>
      ask<Reading[]>(`rooms/${roomId}/readings?${between(from, to)}`),
    days: (from, to) => ask<DayUse[]>(`days?${between(from, to)}`),
  };
}
```

Then hand it over in `src/stat/index.ts`, and nothing else in the app has to know:

```ts
export const thermostat: Thermostat = httpThermostat(
  'https://heat.example.com'
);
```

- **A step of the schedule** has an `at` too, in minutes after midnight, which is a number and stays one.
- **Temperatures** are °F all the way through, and are written in the unit a person picked.
- **Readings** come every ten minutes, and the roll counts on that.
- **The house's `at`** is your thermostat's own time. An answer with an earlier one is dropped, so a slow one
  can't take back a change.
- **The schedule, holds and time away** are sent to your thermostat, which has to keep them: a browser
  that's closed can't change a target. `src/stat/plan.ts` says what the app takes them to mean.
- **A change that fails** rejects with an `Error`, whose message is what the person reads, and the page
  goes back to what the house says.
- **Notes, reminders, the price and the units** stay in this browser. `src/data/kept.ts` is where to put
  them on a server.

## Add a card

A card is one file. The board gives it its heading, its settings form, its place in the picker, and a
tile of its own to fail in, so one that breaks leaves the rest alone. This is the whole of
`src/widgets/coldestHour.tsx`:

```tsx
import { defineWidget } from '../blocks/widget-board';
import { useHouse, useReadings } from '../data/house';
import { useWords } from '../data/words';
import { addDays, atMinutes } from '../stat/time';

export const coldestHour = defineWidget({
  id: 'coldest-hour',
  name: 'Coldest hour',
  about: 'Last night’s low, inside and out.',
  icon: 'snowflake',
  sizes: ['small'],
  component: function ColdestHour() {
    const { house, now } = useHouse();
    const { clock, degrees } = useWords();
    const night =
      useReadings(
        house.rooms[0].id,
        atMinutes(addDays(now, -1), 21 * 60),
        atMinutes(now, 9 * 60)
      ) ?? [];
    if (!night.length)
      return <p className="quiet">Nothing written down yet.</p>;
    const low = night.reduce((a, b) => (b.outside < a.outside ? b : a));
    const inside = Math.min(...night.map(one => one.inside));
    return (
      <>
        <p className="big-figure figure">{degrees(low.outside)}</p>
        <p className="quiet">
          At {clock(low.at)}. Inside fell to {degrees(inside)}.
        </p>
      </>
    );
  },
});
```

To add one of your own:

1. Write its file in `src/widgets/`. Give it `settings` to have a form: `src/widgets/damp.tsx` asks which
   room.
2. Import it in `src/widgets/index.ts` and put it in the `widgets` list. That's what the picker offers.
3. Put `{ widget: 'coldest-hour' }` in `start`, in the same file, to have it on every new board.

`useHouse()` gives a card the house and the year's days, and `useReadings` a room's readings. Keep an `id`
once people have boards, since that's how a saved board finds its card.

## Leave something out

Three features are each one file in `src/features/`, for whoever would rather not have them. Delete the
file, and then the lines that import and draw it, which `npm run build` names:

- `WhereItCameFrom.tsx`: what the weather, the target and an odd day each added to the month's cost.
- `DegreeCost.tsx`: what the month would cost at each target.
- `Auto.tsx`: the setting that heats and cools by itself, and the gap it keeps.

## Sign in

The demo lets everyone in. Put your check around `HouseProvider` in `src/App.tsx`, so nothing is read from
the house until you know who's there, and have your thermostat refuse what a person may not change, since
hiding a button doesn't stop anyone.

## Images

There are no pictures. The roll and the charts are drawn from the readings, and Thawmark's mark is a pen's
line on ruled paper, drawn for this template in `src/composites/Mark.tsx`. The favicon is the same mark, a
hand-written SVG that `image-provenance.json` records. The icons are Font Awesome's free set, and the type
is Familjen Grotesk and Martian Mono, both under the SIL Open Font License.

## License

MIT, as `LICENSE` says.
