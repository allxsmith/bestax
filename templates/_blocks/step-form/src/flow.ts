// What a stepped form is made of, and the small pieces of it no component
// needs: which steps a visitor meets, and where a half-filled form waits
// between visits.
import type { ReactNode } from 'react';

/** A problem per answer, in words a visitor can act on ("Enter your first name"). */
export type Problems<A> = Partial<Record<keyof A & string, string>>;

/** What a step is handed to draw itself with. */
export interface StepContext<A> {
  /** Every answer so far, this step's and each earlier one's. */
  answers: A;
  /** Set one answer. Its problem, if it had one, goes at once. */
  set: <K extends keyof A & string>(name: K, value: A[K]) => void;
  /** Set several answers at once. */
  merge: (answers: Partial<A>) => void;
  /** This step's problems, once a visitor has tried to leave it with some. */
  problems: Problems<A>;
  /**
   * The props a bestax control (`Input`, `Select`, `TextArea` and the rest)
   * takes for one answer: its `id`, and its problem as the message under it,
   * in danger, with `aria-invalid`. The same props the booking-form block's
   * `problemProps` gives.
   */
  field: (name: keyof A & string) => FieldProps;
  /** Go on, as the step's own button does: check the step, then move. */
  next: () => void;
  /** Go back a step. */
  back: () => void;
  /** Go to a step a visitor has already reached, by its `id`. */
  goTo: (id: string) => void;
  /** True while the step's `onNext`, or the form's `onSubmit`, is running. */
  busy: boolean;
}

export interface FieldProps {
  id: string;
  message: string | undefined;
  messageColor: 'danger';
  color: 'danger' | undefined;
  'aria-invalid': true | undefined;
}

export interface FormStep<A> {
  /** Names the step in the draft and in `goTo`. */
  id: string;
  /** The step's name in the row of steps. Keep it to a word or two. */
  label: string;
  /** The step's heading. */
  title: string;
  /** A line under the heading. */
  intro?: ReactNode;
  /** The step's fields. */
  render: (step: StepContext<A>) => ReactNode;
  /**
   * The problems in this step's answers, none when it may be left. Each key
   * is the answer's name, so its field, drawn with `field(name)`, shows it
   * and the summary links to it.
   */
  validate?: (answers: A) => Problems<A>;
  /**
   * Runs once the step is valid, before the next one shows: ask a server, or
   * work something out. What it returns joins the answers, so a later step
   * reads it. What it throws is shown and the visitor stays.
   */
  onNext?: (answers: A) => Promise<Partial<A> | void> | Partial<A> | void;
  /** What the button that leaves this step says. "Continue" when left out. */
  next?: string;
  /** That button's Font Awesome icon. */
  nextIcon?: string;
  /**
   * False for a step that draws its own way on, with `next()` and `back()`,
   * such as a decision with one large button. The form then draws neither
   * Back nor Continue.
   */
  actions?: boolean;
  /** Leaves the step out while it returns false, as for a co-applicant. */
  when?: (answers: A) => boolean;
  /**
   * The step's answers in a few rows, for the review step. A step without
   * one isn't listed there.
   */
  summary?: (answers: A) => Array<[label: string, value: ReactNode]>;
}

/** The last step of a form that ends in a review of every answer. */
export interface ReviewStep {
  /** Its name in the row of steps. "Review" when left out. */
  label?: string;
  /** Its heading. "Check your answers" when left out. */
  title?: string;
  /** A line under the heading. */
  intro?: ReactNode;
  /**
   * What the visitor has to tick before the form sends, such as "These
   * answers are true". Left out, the review asks for nothing.
   */
  acknowledgement?: ReactNode;
  /** Said when it's left unticked. */
  acknowledgementProblem?: string;
}

/** Where a half-filled form waits: nowhere, this tab, or this browser. */
export interface Draft {
  /**
   * `session` keeps the answers while the tab is open, `local` until the
   * form is sent or cleared, and `off`, the default, keeps nothing. A draft
   * is JSON, so an answer JSON can't hold, a file or a date object, goes in
   * `omit`.
   */
  storage: 'off' | 'session' | 'local';
  /** The key it's kept under. Give each form on a site its own. */
  key: string;
}

interface Saved<A> {
  answers: A;
  step: string;
  reached: number;
}

function store(draft?: Draft): Storage | undefined {
  if (!draft || draft.storage === 'off') return undefined;
  // A browser that blocks storage throws on the property itself.
  try {
    return draft.storage === 'local'
      ? window.localStorage
      : window.sessionStorage;
  } catch {
    return undefined;
  }
}

/** The draft a visitor left, or nothing: none kept, or one that isn't ours. */
export function readDraft<A>(draft?: Draft): Saved<A> | undefined {
  try {
    const text = store(draft)?.getItem(draft!.key);
    if (!text) return undefined;
    const saved: unknown = JSON.parse(text);
    if (
      saved &&
      typeof saved === 'object' &&
      'answers' in saved &&
      saved.answers &&
      typeof saved.answers === 'object' &&
      'step' in saved &&
      typeof saved.step === 'string' &&
      'reached' in saved &&
      typeof saved.reached === 'number'
    )
      return saved as Saved<A>;
  } catch {
    // Unreadable, or not JSON: start fresh.
  }
  return undefined;
}

/** Keeps the draft. A full or blocked store loses it and nothing else. */
export function writeDraft<A>(draft: Draft | undefined, saved: Saved<A>) {
  try {
    store(draft)?.setItem(draft!.key, JSON.stringify(saved));
  } catch {
    // The form still works without its draft.
  }
}

/** Forgets the draft, as sending the form does. */
export function clearDraft(draft?: Draft) {
  try {
    store(draft)?.removeItem(draft!.key);
  } catch {
    // Nothing was kept.
  }
}

/** The id of the review step, which no step of a form's own may take. */
export const REVIEW = 'review';
