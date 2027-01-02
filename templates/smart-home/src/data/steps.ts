/**
 * What a routine can do, a step to each thing. To add one, write it here: the
 * sentence, the rehearsal and the evening's plan all read this list.
 */
import type { Change, Command, Device, DeviceType, Home } from '../hub';

export interface Step {
  id: string;
  icon: string;
  /** "Close" the garage door. */
  verb: string;
  what: string;
  note?: string;
  changes: (home: Home) => Change[];
}

// One that isn't answering is asked too, so the house can say that it can't.
const every = (
  home: Home,
  type: DeviceType,
  set: Command,
  which: (device: Device) => boolean = () => true
): Change[] =>
  home.devices
    .filter(device => device.type === type && which(device))
    .map(device => ({ deviceId: device.id, set }));

const inRoom = (roomId: string) => (device: Device) => device.roomId === roomId;
const off = { on: false };
const lit = (level: number) => ({ on: true, level });

export const STEPS: readonly Step[] = [
  {
    id: 'garage-close',
    icon: 'warehouse',
    verb: 'Close',
    what: 'the garage door',
    note: 'Beeps for 5 seconds first',
    changes: home => every(home, 'garage', { open: false }),
  },
  {
    id: 'front-lock',
    icon: 'lock',
    verb: 'Lock',
    what: 'the front door',
    note: 'Tells you if it can’t',
    changes: home => every(home, 'lock', { locked: true }),
  },
  {
    id: 'lamps-down',
    icon: 'lightbulb',
    verb: 'Turn off',
    what: 'every lamp but the porch and bedroom',
    note: 'Hall goes to 10%',
    changes: home => [
      ...every(
        home,
        'lamp',
        off,
        ({ roomId }) => !['porch', 'bedroom', 'hall'].includes(roomId)
      ),
      ...every(home, 'lamp', lit(10), inRoom('hall')),
    ],
  },
  {
    id: 'lamps-off',
    icon: 'lightbulb',
    verb: 'Turn off',
    what: 'every lamp',
    changes: home => every(home, 'lamp', off),
  },
  {
    id: 'blinds-down',
    icon: 'align-justify',
    verb: 'Lower',
    what: 'all the blinds',
    changes: home => every(home, 'blind', { down: true }),
  },
  {
    id: 'blinds-up',
    icon: 'align-justify',
    verb: 'Raise',
    what: 'all the blinds',
    changes: home => every(home, 'blind', { down: false }),
  },
  {
    id: 'oven-off',
    icon: 'fire-burner',
    verb: 'Turn off',
    what: 'the oven',
    changes: home => every(home, 'machine', off, ({ id }) => id === 'oven'),
  },
  {
    id: 'plugs-off',
    icon: 'plug',
    verb: 'Turn off',
    what: 'the towel rail, the fan and the study screen',
    changes: home =>
      every(home, 'plug', off, ({ roomId }) => roomId !== 'porch'),
  },
  {
    id: 'heat-up',
    icon: 'temperature-half',
    verb: 'Set the heat',
    what: 'to 69°',
    changes: home =>
      every(home, 'climate', { target: 69 }, device => 'target' in device),
  },
  {
    id: 'heat-down',
    icon: 'temperature-half',
    verb: 'Set the heat',
    what: 'to 62°',
    changes: home =>
      every(home, 'climate', { target: 62 }, device => 'target' in device),
  },
  {
    id: 'kitchen-on',
    icon: 'lightbulb',
    verb: 'Turn on',
    what: 'the kitchen lamps, to 60%',
    changes: home => every(home, 'lamp', lit(60), inRoom('kitchen')),
  },
  {
    id: 'porch-on',
    icon: 'lightbulb',
    verb: 'Turn on',
    what: 'the porch lamp',
    changes: home => every(home, 'lamp', lit(80), inRoom('porch')),
  },
  {
    id: 'otto-dim',
    icon: 'lightbulb',
    verb: 'Dim',
    what: 'Otto’s lamps to 15%',
    changes: home => every(home, 'lamp', lit(15), inRoom('otto')),
  },
  {
    id: 'bedroom-off',
    icon: 'lightbulb',
    verb: 'Turn off',
    what: 'the bedroom lamps',
    changes: home => every(home, 'lamp', off, inRoom('bedroom')),
  },
  {
    id: 'tap-off',
    icon: 'droplet',
    verb: 'Shut',
    what: 'the garden tap',
    changes: home => every(home, 'plug', off, ({ id }) => id === 'garden-tap'),
  },
  {
    id: 'lamps-all',
    icon: 'lightbulb',
    verb: 'Turn on',
    what: 'every lamp',
    changes: home => every(home, 'lamp', lit(100)),
  },
];

export const stepOf = (id: string) => STEPS.find(step => step.id === id);

/** Everything a list of steps does, in order, so a later one has the last word. */
export const changesOf = (ids: readonly string[], home: Home): Change[] =>
  ids.flatMap(id => stepOf(id)?.changes(home) ?? []);
