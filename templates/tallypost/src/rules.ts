// What a rule fits, and what it does, in code and in words. The mock sorts new
// mail with it, and the rules page counts what a rule would have caught.
import {
  TEAM,
  type Condition,
  type Conversation,
  type Label,
  type Rule,
} from './data/seed';

const words = (one: Conversation, { where }: Condition) => {
  if (where === 'from') return one.person.email;
  if (where === 'subject') return one.subject;
  return one.messages
    .filter(m => m.from === 'them')
    .flatMap(m => m.text)
    .join(' ');
};

const holds = (one: Conversation, condition: Condition) => {
  const sought = condition.text.trim().toLowerCase();
  if (!sought) return false;
  const text = words(one, condition).toLowerCase();
  if (condition.test === 'ends') return text.endsWith(sought);
  // One that starts with a sign, such as "@", is found wherever it is.
  if (!/^[\p{L}\p{N}]/u.test(sought)) return text.includes(sought);
  // From the start of a word, so "left" isn't found in "cleft".
  return text
    .split(/(?<![\p{L}\p{N}])/u)
    .some((_, at, parts) => parts.slice(at).join('').startsWith(sought));
};

export const fits = (rule: Pick<Rule, 'any'>, one: Conversation) =>
  one.messages.some(m => m.from === 'them') &&
  rule.any.some(condition => holds(one, condition));

const WHERE = { from: 'From', subject: 'Subject', message: 'Message' };
const TEST = { has: 'has', ends: 'ends in' };

/** "Subject has “book”, “reserve” or “move”". */
export function sayWhen({ any }: Pick<Rule, 'any'>) {
  const groups = new Map<string, string[]>();
  for (const { where, test, text } of any) {
    const start = `${WHERE[where]} ${TEST[test]}`;
    groups.set(start, [...(groups.get(start) ?? []), `“${text}”`]);
  }
  const or = new Intl.ListFormat('en-US', { type: 'disjunction' });
  return [...groups]
    .map(([start, texts], k) => {
      const line = `${start} ${or.format(texts)}`;
      return k ? line[0]!.toLowerCase() + line.slice(1) : line;
    })
    .join(', or ');
}

/** "Add School groups, assign to Dev Rowanhall". */
export function sayThen(rule: Rule, labels: Label[], me: string) {
  const label = labels.find(l => l.id === rule.label)?.name;
  const parts = [
    label && `add ${label}`,
    rule.who && `assign to ${rule.who === 'me' ? me : TEAM[rule.who].name}`,
    rule.done && 'mark done',
  ].filter(Boolean);
  const line = parts.join(', ') || 'nothing yet';
  return line[0]!.toUpperCase() + line.slice(1);
}
