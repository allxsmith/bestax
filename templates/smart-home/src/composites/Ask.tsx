/**
 * Ask the house: a command menu that goes anywhere, runs anything with a name,
 * and takes a line such as "kitchen lamps 40".
 */
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Button,
  Command,
  Icon,
  Kbd,
  type CommandAction,
} from '@allxsmith/bestax-bulma';
import type { Change, Home, Reason } from '../hub';
import { MOODS } from '../data/moods';
import { useRoutines } from '../data/routines';
import { changesOf } from '../data/steps';
import {
  byCasey,
  lampsReason,
  lampsTo,
  ofType,
  useHome,
  useMood,
} from '../home';
import { useDegreeWords, useSettings, type Settings } from '../data/settings';
import { PLACES } from './places';

interface Asked {
  icon: string;
  reason: Reason;
  changes: Change[];
}

/** A level, or off or on, after a room's name: "lamps 40", "off", "lights to 40%". */
const LEVEL =
  /^(?:’s)?(?: room)?(?: (?:lamps?|lights?))?(?: (?:to|at))? (?:(off)|(on)|(\d{1,3}) ?%?)$/;
/** The heat, after a room's name or for the whole house: "heat 70", "heat to 21°". */
const HEAT =
  /^(?:’s)?(?: room)?(?: (?:to|at))? ?heat(?: (?:to|at))? (\d{1,2})°?$/;

/** What a line asks for, when it's a room and a level, or the heat. */
function understand(
  words: string,
  home: Home,
  unit: Settings['unit']
): Asked | null {
  const line = words.toLowerCase().replaceAll("'", '’').trim();
  const room = home.rooms.find(({ name }) =>
    line.startsWith(name.toLowerCase().replace(/(’s)? room$/, ''))
  );
  const rest = room
    ? line.slice(room.name.toLowerCase().replace(/(’s)? room$/, '').length)
    : line;
  const [, warmth] = HEAT.exec(rest) ?? [];
  if (warmth) {
    const asked =
      unit === 'c' ? Math.round((Number(warmth) * 9) / 5 + 32) : Number(warmth);
    const target = Math.min(80, Math.max(50, asked));
    const heated = ofType(home, 'climate', room?.id).filter(
      device => device.target !== undefined
    );
    if (!heated.length) return null;
    return {
      icon: 'temperature-half',
      reason: byCasey(
        'heat',
        room ? `${room.name} set to ${target}°` : `Heat to ${target}°`
      ),
      changes: heated.map(({ id }) => ({ deviceId: id, set: { target } })),
    };
  }
  const said = LEVEL.exec(rest);
  if (!room || !said) return null;
  const [, off, on, number] = said;
  const level = off ? 0 : on ? 80 : Math.min(100, Number(number));
  const changes = lampsTo(home, room.id, level);
  if (!changes.length) return null;
  return {
    icon: 'lightbulb',
    reason: lampsReason(home, room.id, level),
    changes,
  };
}

export function Ask() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const { home, run } = useHome();
  const { routines } = useRoutines();
  const {
    settings: { unit },
  } = useSettings();
  const inUnit = useDegreeWords();
  const setMood = useMood();
  const navigate = useNavigate();

  const actions = useMemo<CommandAction[]>(() => {
    const asked = understand(query, home, unit);
    return [
      ...(asked
        ? [
            {
              id: 'asked',
              group: 'Do it',
              label: inUnit(asked.reason.title),
              // What was typed is this action, whatever words it used.
              keywords: [query],
              icon: <Icon name={asked.icon} />,
              onSelect: () => void run(asked.changes, asked.reason),
            },
          ]
        : []),
      ...MOODS.map(mood => ({
        id: mood.id,
        group: 'Moods',
        label: mood.name,
        description: mood.about,
        icon: <Icon name={mood.icon} />,
        onSelect: () => setMood(mood),
      })),
      ...home.rooms.map(room => ({
        id: `room-${room.id}`,
        group: 'Rooms',
        label: room.name,
        keywords: ['lamps', 'heat'],
        icon: <Icon name="door-open" />,
        onSelect: () => void navigate(`/rooms/${room.id}`),
      })),
      ...routines.map(routine => ({
        id: `run-${routine.id}`,
        group: 'Run a routine now',
        label: `Run ${routine.name}`,
        icon: <Icon name={routine.icon} />,
        onSelect: () =>
          void run(changesOf(routine.steps, home), {
            kind: 'routine',
            title: `${routine.name} ran early`,
            because: 'Casey, in the app.',
          }),
      })),
      ...PLACES.map(({ to, name, icon }) => ({
        id: to,
        group: 'Go to',
        label: name,
        icon: <Icon name={icon} />,
        onSelect: () => void navigate(to),
      })),
    ];
  }, [query, home, unit, inUnit, routines, run, setMood, navigate]);

  return (
    <>
      <Button
        className="ask"
        displayTouch="none"
        aria-keyshortcuts="Control+K Meta+K"
        onClick={() => setIsOpen(true)}
      >
        <Icon name="magnifying-glass" />
        <span>Ask the house</span>
        <Kbd aria-hidden="true">⌘K</Kbd>
      </Button>
      <Command.Dialog
        shortcut="mod+k"
        open={isOpen}
        onOpenChange={setIsOpen}
        label="Ask the house"
        placeholder="kitchen lamps 40, or a room’s name"
        query={query}
        onQueryChange={setQuery}
        actions={actions}
        empty="Nothing here answers to that. Try a room and a number: hall lamps 20."
      />
    </>
  );
}
