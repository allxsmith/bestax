// The people office, behind one interface. Every page reads and changes it
// through `PeopleOffice`, so a real one takes the place of the demo below and
// nothing else knows. Nothing here is sent to anybody by itself: an answer is
// what somebody wrote and pressed a button to send.
import { useSyncExternalStore } from 'react';
import { z } from 'zod';
import { FILLED, FIRST, ME, TEAM_IDS } from './opening';
import * as rules from './rules';
import { keptStore } from './store';
import { ANSWERS, STAGES, type Office } from './types';

export interface PeopleOffice {
  read: () => Office;
  /** Calls back on every change, from this tab or another. */
  subscribe: (listener: () => void) => () => void;
  /** Somebody opened an application. */
  opened: (applicant: string) => void;
  move: (...given: Parameters<typeof rules.move>) => void;
  /** Sends an answer, with the words somebody wrote. */
  answer: (applicant: string, given: rules.Answer, message: string) => void;
  note: (...given: Parameters<typeof rules.note>) => void;
  remind: (...given: Parameters<typeof rules.remind>) => void;
  /** What an applicant said to an offer. */
  reply: (...given: Parameters<typeof rules.reply>) => void;
  seat: (applicant: string) => void;
  apply: (...given: Parameters<typeof rules.apply>) => void;
  hire: (...given: Parameters<typeof rules.hire>) => void;
  agree: (change: string) => void;
  propose: (...given: Parameters<typeof rules.propose>) => void;
  /** Sends somebody here a message. */
  write: (person: string, message: string) => void;
  tick: (...given: Parameters<typeof rules.tick>) => void;
  nudge: (...given: Parameters<typeof rules.nudge>) => void;
  answerDaysOff: (
    request: string,
    state: 'yes' | 'no' | 'checking',
    message: string
  ) => void;
  startOver: () => void;
}

const day = z.string().regex(/^\d{4}-\d\d-\d\d$/);
const time = z.string().regex(/^\d\d:\d\d$/);
const text = z.string();
const words = z.array(text);
const count = z.number().int().min(0);
const says = z.enum(['she', 'he', 'they']);
const team = z.enum(TEAM_IDS);
const three = z.tuple([text, text, text]);
const entries = z.array(z.object({ on: day, what: text }));
const kind = z.enum(['talk', 'trial']);
const schema = z
  .object({
    people: z.array(
      z.object({
        id: text,
        name: text,
        says,
        team,
        job: text,
        joined: day,
        lead: text.optional(),
        off: z.array(z.object({ from: day, to: day })),
        used: count,
        goals: z.array(
          z.object({ name: text, text, done: count, of: count.min(1) })
        ),
        checkIn: z
          .object({ on: day, said: text, answered: text, next: day })
          .optional(),
        past: entries,
        chair: text.optional(),
      })
    ),
    jobs: z.array(
      z.object({
        id: text,
        title: text,
        team,
        emptySince: day,
        why: text,
        where: text,
        advert: text,
        questions: three,
        asks: three,
        pay: z.number(),
        filledOn: day.optional(),
      })
    ),
    applicants: z.array(
      z.object({
        id: text,
        name: text,
        says,
        job: text,
        stage: z.enum(STAGES),
        applied: day,
        from: z.enum(['site', 'window', 'college', 'known']),
        knownBy: text.optional(),
        told: three,
        waitingSince: day.optional(),
        isRead: z.boolean(),
        meets: z.array(z.object({ kind, on: day, at: time, with: words })),
        notes: z.array(
          z.object({
            by: text,
            kind,
            answers: z
              .array(z.object({ said: z.enum(ANSWERS), saw: text }))
              .length(3),
          })
        ),
        reminded: words,
        past: entries,
        offer: z.object({ pay: z.number(), start: day, by: day }).optional(),
        hasSaidYes: z.boolean().optional(),
        ended: z
          .object({ on: day, how: z.enum(['no', 'withdrew', 'seated']) })
          .optional(),
      })
    ),
    requests: z.array(
      z.object({
        id: text,
        who: text,
        from: day,
        to: day,
        note: text,
        by: day,
        at: time,
        swap: text.optional(),
        state: z.enum(['asked', 'checking', 'yes', 'no']),
      })
    ),
    changes: z.array(
      z.object({
        id: text,
        who: text,
        what: z.enum(['Pay', 'Job', 'Hours']),
        now: text,
        next: text,
        from: day,
        by: text,
        why: text,
        needs: words,
        yeses: count,
      })
    ),
    ticked: words,
    nudged: words,
  })
  .refine(
    // These two are looked up by name, so an office has to have them.
    ({ people }) =>
      [ME, ...FILLED.map(({ who }) => who)].every(who =>
        people.some(({ id }) => id === who)
      )
  );

/** Kept in this browser, and the same in each tab of it. */
function demoOffice(): PeopleOffice {
  const store = keptStore<Office>('trestleby-office', schema, FIRST);
  const take = (step: rules.Step) => store.write(step(store.read()));
  return {
    read: store.read,
    subscribe: store.subscribe,
    opened: id => {
      const one = store.read().applicants.find(each => each.id === id);
      if (one && !one.isRead) take(rules.read(id));
    },
    move: (...given) => take(rules.move(...given)),
    // A real one sends the words. The demo has nobody to send them to.
    answer: (id, given) => take(rules.answer(id, given)),
    note: (...given) => take(rules.note(...given)),
    remind: (...given) => take(rules.remind(...given)),
    reply: (...given) => take(rules.reply(...given)),
    seat: id => take(rules.seat(id)),
    apply: (...given) => take(rules.apply(...given)),
    hire: (...given) => take(rules.hire(...given)),
    agree: id => take(rules.agree(id)),
    propose: (...given) => take(rules.propose(...given)),
    write: () => undefined,
    tick: (...given) => take(rules.tick(...given)),
    nudge: (...given) => take(rules.nudge(...given)),
    answerDaysOff: (id, state) => take(rules.answerDaysOff(id, state)),
    startOver: () => store.write(FIRST),
  };
}

/** The one line to change for a real one. */
export const office: PeopleOffice = demoOffice();

export const useOffice = () =>
  useSyncExternalStore(office.subscribe, office.read);
