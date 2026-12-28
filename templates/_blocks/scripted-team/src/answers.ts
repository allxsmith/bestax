/**
 * Which teammate answers a visitor's post, with what, and when. It's worked
 * out from the posts alone, with no chance in it, so every window that holds
 * the same posts shows the same answers and none has to send them.
 */
import type { TeamAnswer, TeamReplies, TeamScript } from './types';

/** Something a visitor posted. */
export interface VisitorPost {
  id: string;
  who: string;
  channel: string;
  text: string;
  thread?: string;
  /** Milliseconds into the visit. */
  at: number;
  /** The browser's own time, which orders posts made while the team is paused. */
  sent: number;
}

/** An answer on its way. The times are milliseconds into the visit. */
export interface TimedAnswer {
  id: string;
  who: string;
  channel: string;
  thread?: string;
  text: string;
  typingFrom: number;
  at: number;
  react?: { who: string; emoji: string; at: number };
}

/** How long before someone starts to type an answer, in milliseconds. */
const PAUSE_TO_READ = 2000;
/** How long after an answer someone reacts to it. */
const PAUSE_TO_REACT = 1200;
/** The rest someone takes between two things they type. */
const BREATH = 800;

/** How long a line takes to type, in milliseconds. */
export function typingTime(text: string): number {
  const words = text.trim().split(/\s+/).length;
  return Math.min(7000, Math.max(2500, 1480 + words * 210));
}

/** The order posts are read in, the same in every window. */
export const byOrder = (a: VisitorPost, b: VisitorPost) =>
  a.at - b.at || a.sent - b.sent || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

const wordsOf = (text: string): string[] =>
  text
    .toLowerCase()
    .replaceAll('’', "'")
    .match(/[\p{L}\p{N}']+/gu) ?? [];

const hears = (words: string[], listened: string) =>
  listened.endsWith('*')
    ? words.some(word => word.startsWith(listened.slice(0, -1)))
    : words.includes(listened);

const ASKING = new Set(
  'who what when where which why how can could is are do does did will would should has have'.split(
    ' '
  )
);

const isQuestion = (text: string, words: string[]) =>
  text.includes('?') || ASKING.has(words[0]);

/** The answer used least so far, by someone the post names if there is one. */
function leastUsed(
  answers: TeamAnswer[],
  used: Map<TeamAnswer, number>,
  named: Set<string>
): TeamAnswer | undefined {
  const uses = (answer: TeamAnswer) => used.get(answer) ?? 0;
  const least = Math.min(...answers.map(uses));
  const fresh = answers.filter(answer => uses(answer) === least);
  return fresh.find(answer => named.has(answer.who)) ?? fresh[0];
}

function choose(
  replies: TeamReplies,
  text: string,
  used: Map<TeamAnswer, number>,
  named: Set<string>
): TeamAnswer | undefined {
  const words = wordsOf(text);
  let best: { answer: TeamAnswer; score: number } | undefined;
  for (const topic of replies.topics) {
    const answer = leastUsed(topic.says, used, named);
    // A topic that has said all it has to say leaves the next post to others.
    if (!answer || used.has(answer)) continue;
    const heard = topic.hears.filter(word => hears(words, word)).length;
    if (heard === 0) continue;
    const score = heard + (named.has(answer.who) ? 0.5 : 0);
    if (!best || score > best.score) best = { answer, score };
  }
  return (
    best?.answer ??
    leastUsed(
      isQuestion(text, words) ? replies.asked : replies.told,
      used,
      named
    )
  );
}

/** A stretch someone spends typing, in milliseconds into the visit. */
interface Spell {
  who: string;
  from: number;
  to: number;
}

/**
 * The first moment from `wanted` on at which someone can type for `takes`
 * milliseconds, since nobody types two things at once.
 */
function whenFree(spells: Spell[], who: string, wanted: number, takes: number) {
  let from = wanted;
  const theirs = spells
    .filter(spell => spell.who === who)
    .sort((a, b) => a.from - b.from);
  for (const spell of theirs)
    if (from < spell.to + BREATH && spell.from < from + takes + BREATH)
      from = spell.to + BREATH;
  return from;
}

/**
 * The team's answers to `posts`. Someone who posts again before the team
 * starts to type gets one answer to all of it. An answer that has begun never
 * changes, whatever is posted after it.
 */
export function answersTo(
  script: TeamScript,
  posts: readonly VisitorPost[]
): TimedAnswer[] {
  const people = new Map(script.people.map(person => [person.id, person]));
  const used = new Map<string, Map<TeamAnswer, number>>();
  const spells: Spell[] = script.beats.flatMap(beat =>
    beat.kind === 'post' && beat.typing
      ? [
          {
            who: beat.who,
            from: (beat.at - beat.typing) * 1000,
            to: beat.at * 1000,
          },
        ]
      : []
  );
  const answers: TimedAnswer[] = [];
  /** What each visitor has said, in each place, that nobody has answered yet. */
  const unread = new Map<string, string[]>();
  const ordered = [...posts].sort(byOrder);
  ordered.forEach((post, k) => {
    const place = JSON.stringify([post.who, post.channel, post.thread]);
    const said = [...(unread.get(place) ?? []), post.text];
    const goesOn = ordered
      .slice(k + 1)
      .some(
        next =>
          next.at < post.at + PAUSE_TO_READ &&
          next.who === post.who &&
          next.channel === post.channel &&
          next.thread === post.thread
      );
    unread.set(place, goesOn ? said : []);
    const replies = script.replies[post.channel];
    if (goesOn || !replies) return;
    const text = said.join(' ');
    const words = wordsOf(text);
    const named = new Set(
      script.people
        .filter(person => words.includes(person.first.toLowerCase()))
        .map(person => person.id)
    );
    const counts = used.get(post.channel) ?? new Map<TeamAnswer, number>();
    used.set(post.channel, counts);
    const answer = choose(replies, text, counts, named);
    if (!answer) return;
    counts.set(answer, (counts.get(answer) ?? 0) + 1);
    const takes = typingTime(answer.text);
    const typingFrom = whenFree(
      spells,
      answer.who,
      post.at + PAUSE_TO_READ + (people.get(answer.who)?.slow ?? 0) * 1000,
      takes
    );
    const at = typingFrom + takes;
    spells.push({ who: answer.who, from: typingFrom, to: at });
    answers.push({
      id: `${post.id}-answer`,
      who: answer.who,
      channel: post.channel,
      thread: post.thread,
      text: answer.text,
      typingFrom,
      at,
      react: answer.react && { ...answer.react, at: at + PAUSE_TO_REACT },
    });
  });
  return answers;
}
