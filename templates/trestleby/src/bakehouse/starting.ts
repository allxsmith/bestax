// A new starter's first weeks: what has to happen, by when, and who does it.
import { addDays, monthDay, weekday } from './days';
import { DAYS_OFF, ME } from './opening';
import { daysOffLeft, firstName, hasStarted, personOf } from './rules';
import type { Office, Person, TeamId } from './types';

export interface Task {
  id: string;
  /** What it's ticked off as. */
  key: string;
  name: string;
  /** Who does it: an id, or `all`. */
  who: string;
}
export interface Part {
  title: string;
  tasks: readonly Task[];
}

/** What's different for each team: what to hand over, and what to try alone. */
const OWN: Record<
  TeamId,
  {
    key: string;
    kit: string;
    logins: [string, string];
    till: [string, string];
    solo: [string, string];
  }
> = {
  bake: {
    key: 'Key cut for the bakery',
    kit: 'Whites and shoes',
    logins: ['The ovens, one by one', 'dagmar-vesey'],
    till: ['Read the order sheet', 'dagmar-vesey'],
    solo: ['Run a bake, with Dagmar next to you', 'dagmar-vesey'],
  },
  shop: {
    key: 'Key cut for the shop',
    kit: 'Apron and a name badge',
    logins: ['Till and alarm codes', 'zainab-rafiq'],
    till: ['Close one day’s till', 'zainab-rafiq'],
    solo: ['Open up, with Gethin next to you', 'gethin-marlow'],
  },
  van: {
    key: 'Key cut for the van',
    kit: 'Gloves and a warm coat',
    logins: ['The van, inside and out', 'anton-kestrel'],
    till: ['Ride the long round', 'wendeline-park'],
    solo: [
      'Drive the long round, with Wendeline next to you',
      'wendeline-park',
    ],
  },
  off: {
    key: 'Key cut for the office',
    kit: 'Laptop set up',
    logins: ['Bank and payroll logins', 'ludlow-pryce'],
    till: ['Close one day’s till', 'zainab-rafiq'],
    solo: ['Run a payroll, with Ludlow next to you', 'ludlow-pryce'],
  },
};

export function partsOf(person: Person): Part[] {
  const own = OWN[person.team];
  const day = weekday(person.joined);
  const task = (id: string, name: string, who: string): Task => ({
    id,
    key: `${person.id}/${id}`,
    name,
    who,
  });
  return [
    {
      title: `Before ${day}`,
      tasks: [
        task('papers', 'Signed papers back', person.id),
        task('key', own.key, ME),
        task('kit', own.kit, ME),
        task('shops', 'Tell the shops', 'gethin-marlow'),
      ],
    },
    {
      title: day,
      tasks: [
        task('breakfast', 'Breakfast with the night bakers', 'dagmar-vesey'),
        task('walk', 'A walk round both shops', 'gethin-marlow'),
        task('logins', ...own.logins),
      ],
    },
    {
      title: 'The first week',
      tasks: [
        task('sit', 'Sit with each team for an hour', 'all'),
        task('till', ...own.till),
        task('how', 'How’s it going?', ME),
      ],
    },
    {
      title: `By ${monthDay(addDays(person.joined, 28))}`,
      tasks: [
        task('solo', ...own.solo),
        task('check-in', 'First check-in', ME),
      ],
    },
  ];
}

/** Whoever still has something to do before the first day, once each. */
export const holdingUp = (office: Office, person: Person) => {
  const left = partsOf(person)[0]!.tasks.filter(
    ({ key }) => !office.ticked.includes(key)
  );
  return [...new Set(left.map(({ who }) => who))];
};
export const whoDoes = (office: Office, { who }: Task) =>
  who === 'all'
    ? 'Everyone'
    : firstName(personOf(office, who)?.name ?? 'Somebody');

export const startersOf = ({ people }: Office) =>
  people
    .filter(each => !hasStarted(each))
    .sort((one, other) => one.joined.localeCompare(other.joined));
export const leftOf = (person: Person) => daysOffLeft(person, DAYS_OFF);
