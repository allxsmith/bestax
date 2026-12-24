// What a contact form holds and what counts as a problem in it, with no
// React, so a page can check the same values itself.

export interface ContactTopic {
  value: string;
  title: string;
  /** A line under the title, on a card. */
  text?: string;
  /** A Font Awesome name, on a card or a segment. */
  icon?: string;
}

/** A field of the page's own, beside the ones every contact form has. */
export interface ContactField {
  /** Its key in the values' `extras`. */
  name: string;
  label: string;
  kind: 'text' | 'select' | 'date';
  /** A `select`'s choices. */
  options?: string[];
  icon?: string;
  placeholder?: string;
  /** Whether it has to be filled in, always or for some topics by their `value`. */
  required?: boolean | string[];
  /** For a `date`: takes no day before today. */
  notPast?: boolean;
}

export interface ContactValues {
  name: string;
  email: string;
  /** The topic's `value`, or empty while none is picked. */
  topic: string;
  message: string;
  /** Whether the opt-in is ticked. */
  optIn: boolean;
  /** The page's own fields by name. A date is `2026-12-17`. */
  extras: Record<string, string>;
}

export const EMPTY: ContactValues = {
  name: '',
  email: '',
  topic: '',
  message: '',
  optIn: false,
  extras: {},
};

/** What to say about each field with a problem, by its name. */
export type ContactWording = Partial<Record<string, string>>;

const WORDING = {
  name: 'Add your name.',
  email: 'We need an email to answer you.',
  // An address that was typed, but can't be one.
  emailShape:
    'That email needs a name, an @ and a domain, like you@example.com.',
  topic: 'Pick a topic.',
  message: 'Write a few words so we know how to help.',
};

export function toDay(date: Date) {
  const two = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

export function toDate(day: string) {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date, 12);
}

/** The `format` that shows a DateInput's day as `MM/DD/YYYY`, in `en-US`. */
export const DAY_FORMAT: Intl.DateTimeFormatOptions = {
  month: '2-digit',
  day: '2-digit',
  year: 'numeric',
};

/** What to say under a date field whose text isn't a day. */
export const NOT_A_DAY = 'That isn’t a day. Write it as MM/DD/YYYY.';

/**
 * A day from what a visitor types, `01/15/2027` or `01152027`, or from
 * `2027-01-15`, as a browser fills one in. Null when it's none of them, or no
 * such day.
 */
export function parseDay(typed: string) {
  // The year goes last, so one check covers both orders.
  const words = typed.trim().replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$2/$3/$1');
  const parts = /^(?=\d{8}$|\d+\/\d+\/)(\d{1,2})\/?(\d{1,2})\/?(\d{4})$/.exec(
    words
  );
  if (!parts) return null;
  const [month, date, year] = parts.slice(1).map(Number);
  const day = new Date(year, month - 1, date);
  return day.getMonth() === month - 1 && day.getDate() === date ? day : null;
}

/** Midnight, so today itself is a day a date field can take. */
export function startOfToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/**
 * The values a form opens with. A key that's undefined stays empty, and so
 * does a topic the form doesn't offer, as an old link can ask for.
 */
export function startWith(
  initial: Partial<ContactValues> = {},
  topic?: { options: ContactTopic[] }
): ContactValues {
  const given = Object.fromEntries(
    Object.entries(initial).filter(([, value]) => value !== undefined)
  );
  const values: ContactValues = { ...EMPTY, ...given };
  const isOffered = topic?.options.some(({ value }) => value === values.topic);
  return isOffered ? values : { ...values, topic: '' };
}

export const isNeeded = (field: ContactField, topic: string) =>
  Array.isArray(field.required)
    ? field.required.includes(topic)
    : Boolean(field.required);

/** The problems in `values`, by field, in the order the form shows them. */
export function findProblems(
  values: ContactValues,
  {
    fields = [],
    needsTopic = false,
    topicFirst = false,
    wording = {},
  }: {
    fields?: ContactField[];
    needsTopic?: boolean;
    topicFirst?: boolean;
    wording?: ContactWording;
  } = {}
) {
  const words: ContactWording = { ...WORDING, ...wording };
  const found: Record<string, string> = {};
  const say = (field: string, otherwise: string) => {
    found[field] = words[field] ?? otherwise;
  };
  const topic = () => {
    if (needsTopic && !values.topic) say('topic', WORDING.topic);
  };
  if (topicFirst) topic();
  if (!values.name.trim()) say('name', WORDING.name);
  if (!values.email.trim()) say('email', WORDING.email);
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim()))
    found.email = words.emailShape ?? WORDING.emailShape;
  if (!topicFirst) topic();
  for (const field of fields) {
    const value = values.extras[field.name]?.trim() ?? '';
    if (!value && isNeeded(field, values.topic))
      say(field.name, `Fill in ${field.label.toLowerCase()}.`);
    else if (field.notPast && value && value < toDay(new Date()))
      found[field.name] = 'Pick a day that hasn’t passed.';
  }
  if (!values.message.trim()) say('message', WORDING.message);
  return found;
}
