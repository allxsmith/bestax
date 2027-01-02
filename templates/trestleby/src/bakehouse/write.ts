// What the pages say about people and days.
import {
  clock,
  dayAndTime,
  dayName,
  daysFrom,
  monthDay,
  onDay,
  ordinal,
  shortWeekday,
  TODAY,
  weekday,
  addDays,
} from './days';
import { ME, PROMISE, TEAMS } from './opening';
import {
  awayOn,
  firstName,
  hasStarted,
  isLate,
  lastMet,
  nextMeet,
  notesOn,
  openJobs,
  personOf,
  stillAsked,
  toWrite,
  waiting,
  waitOf,
} from './rules';
import { startersOf } from './starting';
import type {
  Applicant,
  MeetKind,
  Office,
  Person,
  Request,
  Says,
} from './types';

const WORDS =
  'no one two three four five six seven eight nine ten eleven twelve'.split(
    ' '
  );
/** "three", or "14" once a word is longer than it's worth. */
export const word = (many: number) => WORDS[many] ?? String(many);
export const capital = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);
export const Word = (many: number) => capital(word(many));
export const several = (many: number, one: string, more = `${one}s`) =>
  `${many} ${many === 1 ? one : more}`;
const inWords = (many: number, one: string, more = `${one}s`) =>
  `${word(many)} ${many === 1 ? one : more}`;
const LIST = new Intl.ListFormat('en-US', { style: 'long' });
/** "Dagmar, Fionn and Cormac" */
export const listed = (names: readonly string[]) =>
  LIST.format(names).replace(/, and /, ' and ');
/** "Gethin’s", "yours" */
export const owned = (name: string) => `${name}’s`;

/** The words that follow from how somebody is spoken of. */
export const SAYS: Record<
  Says,
  {
    they: string;
    them: string;
    their: string;
    theirs: string;
    theyll: string;
    theyre: string;
    have: string;
  }
> = {
  she: {
    they: 'she',
    them: 'her',
    their: 'her',
    theirs: 'hers',
    theyll: 'she’ll',
    theyre: 'she’s',
    have: 'has',
  },
  he: {
    they: 'he',
    them: 'him',
    their: 'his',
    theirs: 'his',
    theyll: 'he’ll',
    theyre: 'he’s',
    have: 'has',
  },
  they: {
    they: 'they',
    them: 'them',
    their: 'their',
    theirs: 'theirs',
    theyll: 'they’ll',
    theyre: 'they’re',
    have: 'have',
  },
};

export const named = (office: Office, id: string) =>
  id === ME ? 'You' : firstName(personOf(office, id)?.name ?? 'Somebody');
/** Who was there, as anybody here would say it. */
const everyone = (office: Office, ids: readonly string[]) =>
  listed(ids.map(id => firstName(personOf(office, id)?.name ?? 'somebody')));

/** "$20 an hour" */
export const hourly = (pay: number) => `$${pay.toFixed(2)} an hour`;

/* ---- The table ---- */
export function tableText(office: Office) {
  const empty = openJobs(office).length;
  const wait = waiting(office);
  const late = wait.filter(isLate).length;
  const chairs = empty
    ? `${Word(empty)} empty ${empty === 1 ? 'chair' : 'chairs'}`
    : 'Every chair is taken';
  return {
    title: `${chairs}, and ${wait.length ? `${word(wait.length)} ${wait.length === 1 ? 'person' : 'people'} waiting for your answer` : 'nobody is waiting for your answer'}`,
    text: `You promise an answer in ${word(PROMISE)} days. ${late ? `${Word(late)} ${late === 1 ? 'has' : 'have'} waited longer.` : 'Nobody has waited longer.'}`,
  };
}
export const waitText = (days: number) =>
  days === 0 ? 'Came today' : several(days, 'day');

/** "Back Friday", "Off today", or "Starts Monday" */
export function awayText(person: Person) {
  if (!hasStarted(person)) return `Starts ${dayName(person.joined)}`;
  const away = awayOn(person);
  if (!away) return undefined;
  return away.from === away.to
    ? 'Off today'
    : `Back ${dayName(addDays(away.to, 1))}`;
}

/** How far somebody has come. A card that was only moved hasn't met anybody. */
export const soFar = (applicant: Applicant) =>
  lastMet(applicant, 'trial')
    ? 'did a trial shift'
    : lastMet(applicant, 'talk')
      ? 'we’ve talked'
      : 'applied';

/** One line on where somebody is: the days they've waited, or what's next. */
export function nextText(applicant: Applicant) {
  if (applicant.hasSaidYes) return 'Said yes';
  const days = waitOf(applicant);
  if (days !== undefined)
    return days ? `Waiting ${several(days, 'day')}` : 'Came today';
  const meet = nextMeet(applicant);
  if (meet)
    return `${capital(meet.on === TODAY && meet.at >= '18' ? 'tonight' : dayName(meet.on))}, ${clock(meet.at)}`;
  if (applicant.offer) return `Answers by ${dayName(applicant.offer.by)}`;
  return 'Has your answer';
}

const KINDS: Record<MeetKind, string> = {
  talk: 'talk',
  trial: 'trial shift',
};
export const kindName = (kind: MeetKind) => KINDS[kind];

/** Where somebody is, in a sentence or two, at the top of their page. */
export function whereText(applicant: Applicant) {
  const { ended, offer, says, hasSaidYes } = applicant;
  const { theyll, theirs } = SAYS[says];
  if (ended)
    return ended.how === 'seated'
      ? `Said yes, and has a chair.`
      : ended.how === 'no'
        ? `Had your answer ${onDay(ended.on)}.`
        : `Said no to your offer ${onDay(ended.on)}.`;
  if (hasSaidYes)
    return `Said yes. The chair is ${theirs} once everybody else has had an answer.`;
  const days = waitOf(applicant);
  if (days === undefined) {
    const meet = nextMeet(applicant);
    if (meet)
      return `Has a ${kindName(meet.kind)} ${dayAndTime(meet.on, meet.at)}.`;
    return offer
      ? `Has your offer, and answers by ${dayName(offer.by)}.`
      : 'Has your answer.';
  }
  const meet = lastMet(applicant, 'trial') ?? lastMet(applicant, 'talk');
  const wondering = `so ${theyll} be wondering`;
  if (!meet) {
    const ago = daysFrom(applicant.applied);
    return ago
      ? `Applied ${inWords(ago, 'day')} ago${days > PROMISE ? `. You promised an answer in ${word(PROMISE)}.` : '.'}`
      : 'Applied today.';
  }
  const first =
    meet.kind === 'trial'
      ? `Did a trial shift ${onDay(meet.on)}`
      : `You talked ${onDay(meet.on)}`;
  return `${first}. It’s been ${inWords(days, 'day')}, ${wondering}.`;
}

/** Everything that has happened, the newest first. */
export function historyOf(office: Office, applicant: Applicant) {
  const { meets, past, applied, says, from, knownBy } = applicant;
  return [
    ...past,
    ...meets
      .filter(({ on }) => on < TODAY)
      .map(meet => ({
        on: meet.on,
        what: `${meet.kind === 'trial' ? 'Paid trial shift' : 'Talked'} with ${everyone(office, meet.with)}`,
      })),
    {
      on: applied,
      what:
        from === 'known' && knownBy
          ? `Applied. ${named(office, knownBy)} knows ${SAYS[says].them}`
          : 'Applied',
    },
  ]
    .map((each, at) => ({ ...each, at }))
    .sort((one, other) => other.on.localeCompare(one.on) || one.at - other.at)
    .map(({ on, what }) => ({ on, what }));
}

/** Who can open somebody's page: Casey, and whoever meets them. */
export const seenBy = (office: Office, { meets }: Applicant) =>
  everyone(office, [
    ...new Set([ME, ...[...meets].reverse().flatMap(meet => meet.with)]),
  ]);

/* ---- Today ---- */
export interface Due {
  id: string;
  when: string;
  title: string;
  text: string;
  to: string;
}
export function dueToday(office: Office): Due[] {
  const list: (Due & { at: string })[] = [];
  for (const one of office.applicants.filter(each => !each.ended)) {
    const to = `/hiring/${one.job}/${one.id}`;
    const meet = nextMeet(one);
    if (meet?.on === TODAY)
      list.push({
        id: `${one.id}-meet`,
        at: `1${meet.at}`,
        when: clock(meet.at),
        title: `${owned(one.name)} ${kindName(meet.kind)}`,
        text: `With ${everyone(office, meet.with)}, ${meet.kind === 'trial' ? TEAMS[office.jobs.find(({ id }) => id === one.job)!.team].place.toLowerCase() : 'in the office'}`,
        to,
      });
    for (const kind of stillAsked(one))
      for (const who of toWrite(one, kind)) {
        const sent = notesOn(one, kind).map(({ by }) => by);
        list.push({
          id: `${one.id}-${kind}-${who}`,
          at: '3',
          when: 'Any time',
          title: `${who === ME ? 'Your' : owned(named(office, who))} notes on ${one.name}`,
          text: sent.length
            ? `${everyone(office, sent)} ${sent.length === 1 ? 'has' : 'have'} sent theirs`
            : 'Nobody has sent theirs yet',
          to,
        });
      }
  }
  for (const asked of office.requests.filter(
    ({ state }) => state === 'asked' || state === 'checking'
  )) {
    const away = awayWith(office, asked).length;
    list.push({
      id: asked.id,
      at: `2${asked.at}`,
      when: `By ${clock(asked.at)}`,
      title: `${named(office, asked.who)} asks for ${asked.from === asked.to ? `a ${weekday(asked.from)}` : 'days'} off`,
      text: `${monthDay(asked.from)}, and ${away ? `${word(away)} ${away === 1 ? 'other is' : 'others are'} away` : 'nobody else is away'}`,
      to: '/time-off',
    });
  }
  for (const each of office.changes.filter(
    ({ needs, yeses }) => needs[yeses] === ME
  ))
    list.push({
      id: each.id,
      at: '3',
      when: 'Any time',
      title: `A change for ${personOf(office, each.who)?.name ?? 'somebody'}`,
      text: `${named(office, each.by)} asked, and it needs your yes`,
      to: `/people/${each.who}`,
    });
  return list.sort((one, other) => one.at.localeCompare(other.at));
}

/* ---- People ---- */
export function peopleTitle(office: Office) {
  const here = office.people.filter(hasStarted).length;
  const soon = startersOf(office);
  const first = soon[0];
  return first
    ? `${here} people, and ${word(soon.length)} ${soon.length === 1 ? onDay(first.joined) : 'starting soon'}`
    : `${here} people`;
}

/* ---- Time off ---- */
/** Who else in the team is away on the day that's asked for. */
export function awayWith(office: Office, { who, from }: Request) {
  const team = personOf(office, who)?.team;
  return office.people.filter(
    each =>
      each.id !== who &&
      each.team === team &&
      each.joined <= from &&
      awayOn(each, from)
  );
}
/** How many of a team are in on a day, as if every request were a yes. */
export function inOn(office: Office, team: Person['team'], day: string) {
  const isAsking = (id: string) =>
    office.requests.some(
      ({ who, from, to, state }) =>
        who === id &&
        (state === 'asked' || state === 'checking') &&
        day >= from &&
        day <= to
    );
  return office.people.filter(
    each =>
      each.team === team &&
      each.joined <= day &&
      !awayOn(each, day) &&
      !isAsking(each.id)
  ).length;
}
export const teamOn = (office: Office, team: Person['team'], day: string) =>
  office.people.filter(each => each.team === team && each.joined <= day).length;

export function requestText(office: Office, asked: Request) {
  const one = personOf(office, asked.who)!;
  const name = firstName(one.name);
  const team = TEAMS[one.team];
  const away = awayWith(office, asked).map(each => firstName(each.name));
  const left = inOn(office, one.team, asked.from);
  const all = teamOn(office, one.team, asked.from);
  const least = weekday(asked.from) === 'Saturday' && team.leastOnSaturday;
  const isOneDay = asked.from === asked.to;
  return {
    title: `${name} wants ${isOneDay ? `${weekday(asked.from)} the ${ordinal(asked.from)}` : `${monthDay(asked.from)} to ${monthDay(asked.to)}`} off`,
    text: `${away.length ? `${listed(away)} ${away.length === 1 ? 'is' : 'are'} away that day already` : 'Nobody else is away that day'}, so ${word(left)} of the ${word(all)} ${team.many} would be in.`,
    least: least
      ? `You’ve asked for at least ${word(least)} ${team.many} on a Saturday. This leaves ${left === least ? `exactly ${word(left)}` : left > least ? word(left) : `only ${word(left)}`}.`
      : undefined,
  };
}

/** The working days of the next two weeks: the bakery rests on Sundays. */
export const TWO_WEEKS = Array.from({ length: 13 }, (_, at) =>
  addDays('2027-02-15', at)
).filter(day => shortWeekday(day) !== 'Sun');

/** "three weeks" */
export const ahead = (day: string) => inWords(daysFrom(TODAY, day), 'day');
