// What can be done, as steps from one state of the office to the next. Nothing
// here compares one person with another: no step scores, sorts or ranks them.
import { daysFrom, TODAY } from './days';
import { idOf, ME, NOTES_FOR_OFFER, person, PROMISE } from './opening';
import {
  STAGES,
  type Applicant,
  type Change,
  type Job,
  type Meet,
  type MeetKind,
  type Note,
  type Office,
  type Person,
  type Says,
  type Source,
  type Stage,
  type TeamId,
} from './types';

export type Step = (office: Office) => Office;

/* ---- Hiring ---- */
export const isOpen = ({ ended }: Applicant) => !ended;
/** Everybody still asking about a job, whoever came first first. */
export const askingFor = ({ applicants }: Office, job: string) =>
  applicants
    .filter(each => each.job === job && isOpen(each))
    .sort((one, other) => one.applied.localeCompare(other.applied));
export const openJobs = ({ jobs }: Office) => jobs.filter(job => !job.filledOn);

/** The days somebody has waited for us, or nothing when it's their turn. */
export const waitOf = ({ waitingSince, ended }: Applicant) =>
  waitingSince && !ended ? daysFrom(waitingSince) : undefined;
export const isLate = (applicant: Applicant) =>
  (waitOf(applicant) ?? 0) > PROMISE;
/** Everybody waiting for us, the longest wait first. */
export const waiting = ({ applicants }: Office) =>
  applicants
    .filter(each => waitOf(each) !== undefined)
    .sort((one, other) => waitOf(other)! - waitOf(one)!);

/** The talk or trial shift that's still to come. */
export const nextMeet = ({ meets, ended }: Applicant) =>
  ended ? undefined : meets.find(({ on }) => on >= TODAY);
export const meetOf = ({ meets }: Applicant, kind: MeetKind) =>
  meets.findLast(meet => meet.kind === kind);
/** A talk or a trial shift that has been, so there's something to write. */
export const hasBeen = (meet: Meet | undefined) =>
  meet !== undefined && meet.on < TODAY;
/** The latest one that has been, whatever is still to come. */
export const lastMet = ({ meets }: Applicant, kind: MeetKind) =>
  meets.findLast(meet => meet.kind === kind && hasBeen(meet));
export const notesOn = ({ notes }: Applicant, kind: MeetKind) =>
  notes.filter(note => note.kind === kind);
/** Who was there and hasn't written yet. */
export const toWrite = (applicant: Applicant, kind: MeetKind) =>
  (lastMet(applicant, kind)?.with ?? []).filter(who =>
    notesOn(applicant, kind).every(({ by }) => by !== who)
  );
/** What there's still a use in writing about: a trial shift puts the talk before it behind them. */
export const stillAsked = (applicant: Applicant): MeetKind[] =>
  meetOf(applicant, 'trial') ? ['trial'] : ['talk'];
/** Nobody reads the others' notes until they've sent their own. */
export const canRead = (applicant: Applicant, kind: MeetKind, who = ME) =>
  !toWrite(applicant, kind).includes(who);

/** Why somebody can't go to a stage, or nothing when they can. */
export function whyNot(office: Office, applicant: Applicant, stage: Stage) {
  if (!applicant.isRead) return 'Read it first';
  // What they say to it is the only step left.
  if (applicant.offer && stage !== 'Offer') return 'Already has an offer';
  // Two offers could both get a yes, and there's one chair.
  if (stage === 'Offer' && othersOn(office, applicant).some(each => each.offer))
    return 'Someone else has an offer';
  if (stage === 'Offer' && notesOn(applicant, 'trial').length < NOTES_FOR_OFFER)
    return 'Needs two people’s notes';
  return undefined;
}

const change =
  (
    id: string,
    next: (applicant: Applicant, office: Office) => Partial<Applicant>
  ): Step =>
  office => ({
    ...office,
    applicants: office.applicants.map(each =>
      each.id === id && isOpen(each) ? { ...each, ...next(each, office) } : each
    ),
  });

export const read = (id: string) => change(id, () => ({ isRead: true }));

/** Puts somebody at a stage. It tells them nothing, so a wait goes on. */
export const move = (id: string, stage: Stage) =>
  change(id, (each, office) =>
    each.stage === stage || whyNot(office, each, stage) ? {} : { stage }
  );

export type Answer =
  | { kind: 'ask'; meet: Meet; what: string }
  | { kind: 'offer'; pay: number; start: string; by: string; what: string }
  | { kind: 'no'; what: string };

/** An answer somebody here wrote. It's what ends a wait. */
export const answer = (id: string, given: Answer) =>
  change(id, (each, office) => {
    // A no isn't there to give until the application has been opened.
    if (!each.isRead) return {};
    const past = [...each.past, { on: TODAY, what: given.what }];
    const heard = { past, waitingSince: undefined };
    if (given.kind === 'no')
      return { ...heard, ended: { on: TODAY, how: 'no' as const } };
    // Nobody is asked in again, or sent a second offer, once they have one.
    if (each.offer) return {};
    if (given.kind === 'offer') {
      if (whyNot(office, each, 'Offer')) return {};
      const { pay, start, by } = given;
      // An offer calls off whatever was still to come.
      const meets = each.meets.filter(hasBeen);
      return { ...heard, meets, stage: 'Offer', offer: { pay, start, by } };
    }
    return {
      ...heard,
      // Another day for the same thing leaves the card where it is.
      stage:
        nextMeet(each)?.kind === given.meet.kind
          ? each.stage
          : given.meet.kind === 'talk'
            ? 'Talk'
            : 'Trial shift',
      meets: [...each.meets.filter(hasBeen), given.meet],
    };
  });

export const note = (id: string, written: Note) =>
  change(id, each =>
    toWrite(each, written.kind).includes(written.by)
      ? { notes: [...each.notes, written] }
      : {}
  );
export const remind = (id: string, who: string) =>
  change(id, each => ({ reminded: [...new Set([...each.reminded, who])] }));

/** What they said to the offer. */
export const reply = (id: string, isYes: boolean) =>
  change(id, each =>
    !each.offer
      ? {}
      : isYes
        ? { hasSaidYes: true }
        : { ended: { on: TODAY, how: 'withdrew' } }
  );

/**
 * Two people to meet somebody on a day, and nobody who's away on it. Whoever
 * was going to be there already stays, then Casey for a talk, then the team
 * the job is in. An offer needs notes from two.
 */
export function whoMeets(
  office: Office,
  applicant: Applicant,
  kind: MeetKind,
  on: string
) {
  const team = jobOf(office, applicant.job)?.team;
  const booked = nextMeet(applicant);
  const going = booked?.kind === kind ? booked.with : [];
  const all = [
    ...going,
    ...(kind === 'talk' ? [ME] : []),
    ...office.people.filter(each => each.team === team).map(({ id }) => id),
  ];
  return [...new Set(all)]
    .filter(id => {
      const one = personOf(office, id);
      return one && one.joined <= on && !awayOn(one, on);
    })
    .slice(0, kind === 'talk' ? going.length || 2 : Math.max(going.length, 2));
}

/** Everybody else who still has to hear before a chair gets a name. */
export const othersOn = (office: Office, { id, job }: Applicant) =>
  askingFor(office, job).filter(each => each.id !== id);

/** The chair gets a name, once everybody else has had an answer. */
export const seat =
  (id: string): Step =>
  office => {
    const one = office.applicants.find(each => each.id === id);
    const job = office.jobs.find(each => each.id === one?.job);
    if (
      !one?.hasSaidYes ||
      !one.offer ||
      !isOpen(one) ||
      !job ||
      othersOn(office, one).length
    )
      return office;
    const sat = person(
      one.name,
      one.says,
      job.team,
      job.title,
      one.offer.start,
      { chair: job.id }
    );
    return {
      ...office,
      people: [...office.people, { ...sat, id: freeId(office, sat.id) }],
      jobs: office.jobs.map(each =>
        each.id === job.id ? { ...each, filledOn: TODAY } : each
      ),
      applicants: office.applicants.map(each =>
        each.id === id ? { ...each, ended: { on: TODAY, how: 'seated' } } : each
      ),
    };
  };

/** Two people can share a name, and their pages can't share an address. */
function freeId({ people, applicants }: Office, id: string) {
  const isTaken = (each: string) =>
    people.some(one => one.id === each) ||
    applicants.some(one => one.id === each && isOpen(one) && each !== id);
  let free = id;
  for (let more = 2; isTaken(free); more += 1) free = `${id}-${more}`;
  return free;
}

export const apply =
  (given: {
    name: string;
    says: Says;
    job: string;
    from: Source;
    told: Applicant['told'];
  }): Step =>
  office => {
    const wanted = idOf(given.name) || 'somebody';
    let id = wanted;
    for (
      let more = 2;
      office.applicants.some(each => each.id === id);
      more += 1
    )
      id = `${wanted}-${more}`;
    return {
      ...office,
      applicants: [
        ...office.applicants,
        {
          ...given,
          id,
          stage: 'New',
          applied: TODAY,
          waitingSince: TODAY,
          isRead: false,
          meets: [],
          notes: [],
          reminded: [],
          past: [],
        },
      ],
    };
  };

/* ---- People ---- */
export const hasStarted = ({ joined }: Person) => joined <= TODAY;
export const awayOn = ({ off }: Person, day = TODAY) =>
  off.find(({ from, to }) => day >= from && day <= to);

export const hire =
  (given: {
    name: string;
    says: Says;
    team: TeamId;
    job: string;
    joined: string;
  }): Step =>
  office => {
    const one = person(
      given.name,
      given.says,
      given.team,
      given.job,
      given.joined
    );
    return {
      ...office,
      people: [
        ...office.people,
        { ...one, id: freeId(office, one.id || 'somebody') },
      ],
    };
  };

/** Casey's yes, or the next person's. */
export const agree =
  (id: string): Step =>
  office => ({
    ...office,
    changes: office.changes.map(each =>
      each.id === id && each.needs[each.yeses] === ME
        ? { ...each, yeses: each.yeses + 1 }
        : each
    ),
  });
export const propose =
  (given: Omit<Change, 'id' | 'yeses' | 'needs' | 'by'>): Step =>
  office => ({
    ...office,
    changes: [
      ...office.changes,
      {
        ...given,
        id: `${given.who}-${office.changes.length + 1}`,
        by: ME,
        needs: ['ludlow-pryce'],
        yeses: 0,
      },
    ],
  });

export const tick =
  (key: string, isDone: boolean): Step =>
  office => ({
    ...office,
    ticked: isDone
      ? [...new Set([...office.ticked, key])]
      : office.ticked.filter(each => each !== key),
  });
export const nudge =
  (key: string): Step =>
  office => ({ ...office, nudged: [...new Set([...office.nudged, key])] });

/* ---- Time off ---- */
export const daysOffLeft = ({ used }: Person, all: number) =>
  Math.max(0, all - used);

export const answerDaysOff =
  (id: string, state: 'yes' | 'no' | 'checking'): Step =>
  office => {
    const asked = office.requests.find(each => each.id === id);
    if (!asked || asked.state === 'yes' || asked.state === 'no') return office;
    const { who, from, to } = asked;
    return {
      ...office,
      requests: office.requests.map(each =>
        each.id === id ? { ...each, state } : each
      ),
      people:
        state === 'yes'
          ? office.people.map(each =>
              each.id === who
                ? {
                    ...each,
                    off: [...each.off, { from, to }],
                    used: each.used + daysFrom(from, to) + 1,
                  }
                : each
            )
          : office.people,
    };
  };

/* ---- Looking things up ---- */
export const jobOf = ({ jobs }: Office, id: string): Job | undefined =>
  jobs.find(job => job.id === id);
export const personOf = ({ people }: Office, id: string) =>
  people.find(each => each.id === id);
export const firstName = (name: string) => name.split(' ')[0] ?? name;
/** "CM" */
export const initials = (name: string) => {
  const words = name.split(/\s+/).filter(Boolean);
  return [words[0], words.length > 1 ? words.at(-1) : undefined]
    .map(word => word?.[0]?.toUpperCase() ?? '')
    .join('');
};
/** From the chair to the door, the way the path runs. */
export const FROM_CHAIR = [...STAGES].reverse();
