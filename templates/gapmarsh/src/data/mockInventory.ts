/**
 * What can be reached at Skelderby Ferries, made up. The open doors are the
 * findings every Skelderby dashboard shares, with their hours and due dates.
 */
import {
  due,
  finding,
  service,
  team,
  teamOf,
  type ServiceId,
} from '../blocks/skelderby-world';
import type { Inventory, Place, Point, Way } from '../inventory.ts';
import { kept, withId } from './kept.ts';

const hostOf = (id: ServiceId) => service(id).host;

const PLACES: Place[] = [
  {
    id: 'outside',
    name: 'Anyone outside',
    kind: 'outside',
    holds: 'The whole internet',
  },
  {
    id: 'gate-test',
    name: 'Gate test server',
    kind: 'edge',
    holds: 'A copy of the gates, for testing',
    host: 'gates-test.skelderby.example',
  },
  {
    id: 'screens',
    name: 'Screen editor',
    kind: 'edge',
    holds: 'What 31 port screens show',
    host: hostOf('screens'),
  },
  {
    id: 'builds',
    name: 'Build server',
    kind: 'edge',
    holds: 'Code, and what it takes to ship it',
    host: hostOf('builds'),
  },
  {
    id: 'freight',
    name: 'Freight desk',
    kind: 'edge',
    holds: 'Who’s shipping what',
    host: hostOf('freight'),
  },
  {
    id: 'tracker',
    name: 'Old boat tracker',
    kind: 'edge',
    holds: 'The tracker as it was in 2024',
    host: 'boats-old.skelderby.example',
  },
  {
    id: 'ports',
    name: 'Ports network',
    kind: 'inside',
    holds: 'Gates, screens and desks at four harbors',
  },
  {
    id: 'staff',
    name: 'Staff network',
    kind: 'inside',
    holds: 'Everything staff reach once they’re signed in',
  },
  {
    id: 'boats',
    name: 'Boat network',
    kind: 'inside',
    holds: 'Six boats, and where they are',
  },
  {
    id: 'payments',
    name: 'Payments',
    kind: 'data',
    holds: 'Payments and refunds',
  },
  {
    id: 'bookings',
    name: 'Bookings',
    kind: 'data',
    holds: 'Who sailed, when, and with whom',
  },
  {
    id: 'crew',
    name: 'Crew files',
    kind: 'data',
    holds: 'Names, addresses and hours of 140 crew',
  },
  {
    id: 'cargo',
    name: 'Cargo lists',
    kind: 'data',
    holds: 'Who’s shipping what, and to where',
  },
];

const WAYS: Way[] = [
  {
    from: 'outside',
    to: 'gate-test',
    why: 'The test server answers anyone',
  },
  {
    from: 'outside',
    to: 'screens',
    why: 'Every screen shares one password',
  },
  {
    from: 'outside',
    to: 'builds',
    why: 'The build server can be reached from outside',
  },
  {
    from: 'outside',
    to: 'freight',
    why: 'The freight desk asks for no second step',
  },
  { from: 'outside', to: 'tracker', why: 'The old address still answers' },
  {
    from: 'gate-test',
    to: 'ports',
    why: 'Test gates sit on the same network as real ones',
  },
  { from: 'screens', to: 'ports', why: 'The screens are in the harbors' },
  { from: 'ports', to: 'staff', why: 'Harbor desks are staff desks' },
  { from: 'builds', to: 'staff', why: 'It ships to every service' },
  {
    from: 'freight',
    to: 'staff',
    why: 'Its server sits on the staff network',
  },
  {
    from: 'freight',
    to: 'cargo',
    why: 'It’s where cargo lists are kept',
  },
  { from: 'tracker', to: 'boats', why: 'It still gets positions' },
  {
    from: 'staff',
    to: 'payments',
    why: 'Refunds are sent from staff desks',
  },
  { from: 'staff', to: 'bookings', why: 'Staff look up bookings' },
  { from: 'staff', to: 'crew', why: 'The rota is a staff page' },
  {
    from: 'staff',
    to: 'cargo',
    why: 'Cargo lists open from any desk',
  },
];

/** A door that faces outside, from the finding that leaves it open. */
function door(id: string, place: string, name: string): Point {
  const found = finding(id);
  return {
    id,
    place,
    name,
    title: found.title,
    wrong: found.wrong,
    fix: found.fix,
    done: found.done[0]!.toLowerCase() + found.done.slice(1),
    team: team(teamOf(found)).name,
    hours: found.hours,
    cuts: [{ from: 'outside', to: place }],
    finding: { id, severity: found.severity, due: due(found) },
  };
}

const POINTS: Point[] = [
  {
    id: 'harbors',
    place: 'ports',
    name: 'Put the harbors behind their own gate',
    title: 'The harbors open onto the staff network',
    wrong:
      'Anything on the ports network can reach anything on the staff network.',
    fix: 'Ports desks keep what they need, and nothing else on the staff network answers them.',
    done: 'only the ports desks get through to the staff network.',
    team: team('platform').name,
    hours: 24,
    cuts: [{ from: 'ports', to: 'staff' }],
  },
  door('F-116', 'builds', 'Take the build server off the outside'),
  door('F-119', 'gate-test', 'Turn off the gate test server'),
  door('F-126', 'screens', 'Give each screen its own password'),
  door('F-123', 'freight', 'Ask for a second step at the freight desk'),
  door('F-135', 'tracker', 'Retire the old tracker address'),
];

/** `down` or `slow` under this key in the browser's storage shows how the app copes. */
const MOOD = 'gapmarsh-inventory';
const SLOW = 700;

function mood() {
  try {
    return localStorage.getItem(MOOD);
  } catch {
    return null;
  }
}

/** Answers as an inventory over a network would: in its own time, or not at all. */
async function answer<T>(give: () => T): Promise<T> {
  const now = mood();
  if (now === 'slow') await new Promise(resolve => setTimeout(resolve, SLOW));
  if (now === 'down') throw new Error('The inventory is down');
  return give();
}

const handed = kept('gapmarsh-handed');

/** What you hand over stays in this browser. Everything else is fixed. */
export const mockInventory: Inventory = {
  places: () => answer(() => PLACES),
  ways: () => answer(() => WAYS),
  points: () => answer(() => POINTS),
  handed: () => answer(() => handed.read()),
  hand: (point, isHanded) =>
    answer(() => handed.write(withId(handed.read(), point, isHanded))),
};
