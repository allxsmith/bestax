# Candlewren

A smart home's app, for an invented house, built with [bestax](https://bestax.io), React components
for Bulma v1. Its first page draws the house with its walls off, each room as bright as its lamps, and
says the one thing that needs doing. Under it is a board of widgets that whoever lives there arranges,
and that you can add to with one file.

- **House:** the rooms, the day hour by hour, and the board. Drag the day back to see the house as it
  was, or ahead to see what tonight's routines will do.
- **Rooms:** each room's lamps, heat, blinds and machines, and what has happened in it today.
- **Routines:** a sentence with its choices in yellow, such as "When it's 10:30 PM, every night and
  someone's home". "Try it on the house" draws what it would change before you trust it.
- **Cameras, energy, history and people:** what moved outside, what is using power, why each thing
  happened, and who has a key and when it works.
- **Wall:** the house and its moods on a tablet by the door, at `/wall`.

The house, its people and every figure are made up. It's always 6:38 PM on the same Thursday, and a
reload puts the devices back. The board, the routines, the passes and the settings stay in the browser.

## Run it

```bash
npm install
npm run dev
```

Inside the bestax repository, the folder doesn't run on its own: run
`pnpm --filter @allxsmith/bestax-docs template dev smart-home`, which writes the project out with its
blocks, installs it and starts it.

## Add a widget

A widget is one file. The board gives it its heading, its settings form, its place in the picker, its
tools, and a tile of its own to fail in, so one that breaks leaves the rest alone. This is the whole of
`src/widgets/binDay.tsx`:

```tsx
import { Title } from '@allxsmith/bestax-bulma';
import { choice, defineWidget, toggle } from '../blocks/widget-board';
import { useHome } from '../home';

const DAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export const binDay = defineWidget({
  id: 'bin-day',
  name: 'Bin day',
  about: 'Which bin goes out, and when.',
  icon: 'trash-can',
  sizes: ['small', 'wide'],
  settings: {
    day: choice(
      'Collected on',
      DAYS.map(day => ({ value: day, label: day })),
      'Friday'
    ),
    recycling: toggle('Recycling this week', true),
  },
  component: function BinDay({ settings }) {
    const { now } = useHome();
    const left = (DAYS.indexOf(settings.day) - now.getDay() + 7) % 7;
    return (
      <>
        <Title as="p" size="4" mb="0">
          {settings.recycling ? 'Recycling' : 'General waste'}
        </Title>
        <p className="quiet">
          {left === 0
            ? 'Today'
            : left === 1
              ? 'Out tonight'
              : `${settings.day}, in ${left} days`}
        </p>
      </>
    );
  },
});
```

To add one of your own:

1. Write its file in `src/widgets/`. `settings` is its form: `choice`, `toggle`, `number` and `text`
   are the fields, each with its label and where it starts. What they hold arrives as `settings`, typed.
2. Import it in `src/widgets/index.ts` and put it in the `widgets` list. That's what the picker offers.
3. Put `{ widget: 'bin-day' }` in `start`, in the same file, to have it on every new board.

`useHome()` gives a widget the house: `home` now, `today`'s history, tonight's `plan`, and `run` to
change something, with an Undo. `src/blocks/widget-board/` is the board itself, and `CLAUDE.md` has the
rest of what a widget can do.

Keep an `id` once people have boards, since that's how a saved board finds its widget. If you drop a
widget, its tile says so and offers to go.

## Connect a real house

The app talks to one object, the `HomeHub` in `src/hub/types.ts`, and the demo's is
`src/hub/demoHub.ts`. Yours has five methods: the time, the house as it is, a way to watch it, a way to send it changes, and
what happened. Here is one over a WebSocket, for a server that answers each request with its `id` and
sends `{ home }` whenever something changes:

```ts
// src/hub/socketHub.ts
import type { Home, HomeHub } from './types';

/** Dates travel as text, so each `at` and `heard` is made a date again. */
const withDates = (key: string, value: unknown) =>
  ['at', 'heard'].includes(key) && typeof value === 'string'
    ? new Date(value)
    : value;

export function socketHub(url: string): HomeHub {
  const watchers = new Set<(home: Home) => void>();
  const waiting = new Map<
    string,
    { resolve: (result: never) => void; reject: (error: Error) => void }
  >();
  let socket: Promise<WebSocket> | undefined;
  let asked = 0;

  const connect = () =>
    (socket ??= new Promise((resolve, reject) => {
      const next = new WebSocket(url);
      next.onopen = () => resolve(next);
      next.onmessage = ({ data }: MessageEvent<string>) => {
        const { id, result, error, home } = JSON.parse(data, withDates);
        if (home) watchers.forEach(watcher => watcher(home));
        const request = waiting.get(id);
        if (!request) return;
        waiting.delete(id);
        if (error) request.reject(new Error(error));
        else request.resolve(result as never);
      };
      // Whoever is watching hears the house again once the line is back.
      next.onclose = () => {
        socket = undefined;
        const lost = new Error('The house didn’t answer.');
        reject(lost);
        waiting.forEach(request => request.reject(lost));
        waiting.clear();
        if (watchers.size) setTimeout(listen, 5000);
      };
    }));

  const ask = async <T>(what: string, body: object = {}): Promise<T> => {
    const open = await connect();
    const id = String(++asked);
    return new Promise<T>((resolve, reject) => {
      waiting.set(id, { resolve, reject });
      open.send(JSON.stringify({ id, what, ...body }));
    });
  };

  const listen = () =>
    ask<Home>('read').then(
      home => watchers.forEach(watcher => watcher(home)),
      // Still down. Closing it again tries again.
      () => undefined
    );

  return {
    now: () => new Date(),
    read: at => ask('read', { at }),
    watch: onChange => {
      watchers.add(onChange);
      return () => watchers.delete(onChange);
    },
    send: (changes, reason) => ask('send', { changes, reason }),
    history: (from, to) => ask('history', { from, to }),
  };
}
```

Then hand it over in `src/hub/index.ts`, and nothing else in the app has to know:

```ts
export const hub: HomeHub = socketHub('wss://hub.example.com');
```

- **The rooms** are drawn where the picture has a place for them, by id: `study`, `bedroom`, `bath`,
  `otto`, `living`, `kitchen`, `hall`, `garage` and `porch`. Any other room is in the lists and off the
  picture, until you give it a place in `sceneRoom` in `src/composites/Stage.tsx`.
- **The past** comes from `history`: each happening carries the changes it made, and the day strip and
  the history page wind the house back with them.
- **A change that fails** rejects with an `Error`, and its message is what the person reads.
- **Routines** are kept and rehearsed here, but a browser that's closed can't run one. Send them to your
  hub from `src/data/routines.ts`, and let it do the work.
- **Passes** are in `src/data/people.ts` and work the same way: your lock decides who it opens for.
- **Energy** is in `src/data/energy.ts`, with the hours and the month as your meter has them.
- **The cameras** are drawings. Put your video in `src/composites/CameraView.tsx`, and mark what has a
  clip with `hasClip`.

## Sign in

The demo lets everyone in. Put your check around `HomeProvider` in `src/App.tsx`, so nothing is read
from the house until you know who's there, and have your hub refuse what a person may not do, since
hiding a button doesn't stop anyone. The names are in `src/data/people.ts`.

## Images

The house and the cameras' views are scenes from bestax's library, drawn as code: `cutaway-house` and
`home-cameras`. Candlewren's mark is a wren in a lit window, drawn for this template in
`src/composites/Mark.tsx`, and the favicon is the same mark, a hand-written SVG that
`image-provenance.json` records. The pass's code is a real QR code, made in the browser. The icons are
Font Awesome's free set, and the type is Gabarito and Albert Sans, both under the SIL Open Font
License.

## License

MIT, as `LICENSE` says.
