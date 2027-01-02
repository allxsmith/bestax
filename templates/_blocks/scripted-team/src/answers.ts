/**
 * Which teammate answers a visitor's post, with what, and when. It's worked
 * out from the posts alone, with no chance in it, so every window that holds
 * the same posts shows the same answers and none has to send them.
 */
import type {
  MadeChannel,
  TeamAnswer,
  TeamAttachment,
  TeamReplies,
  TeamScript,
} from './types';

/** Something a visitor posted. */
export interface VisitorPost {
  id: string;
  who: string;
  channel: string;
  text: string;
  thread?: string;
  attachments?: TeamAttachment[];
  /** The spoken line it answers, by the line's id. The team's answer goes there too. */
  quotes?: string;
  /** Milliseconds into the visit. */
  at: number;
  /** The browser's own time, which orders posts made while the team is paused. */
  sent: number;
  /** Set for something typed in a call, by the call's id. Only who can read that call sees it. */
  call?: string;
  /** Set for something said in a call, by the call's id. */
  sayIn?: string;
}

/** An answer on its way. The times are milliseconds into the visit. */
export interface TimedAnswer {
  id: string;
  who: string;
  channel: string;
  thread?: string;
  quotes?: string;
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

/** The people a post names by their first name. */
function namedIn(script: TeamScript, text: string): Set<string> {
  const words = wordsOf(text);
  return new Set(
    script.people
      .filter(person => words.includes(person.first.toLowerCase()))
      .map(person => person.id)
  );
}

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
  thread: string | undefined,
  used: Map<TeamAnswer, number>,
  named: Set<string>
): TeamAnswer | undefined {
  const words = wordsOf(text);
  let best: { answer: TeamAnswer; score: number } | undefined;
  for (const topic of replies.topics) {
    if (topic.thread !== undefined && topic.thread !== thread) continue;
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

/** How a made channel answers: everyone in it once, then everyone again. */
function madeReplies(
  { anywhere = {} }: TeamScript,
  { members }: MadeChannel
): TeamReplies {
  const inTurn = (kind: 'asked' | 'told') => {
    const each = members.map(id => anywhere[id]?.[kind] ?? []);
    const most = Math.max(0, ...each.map(says => says.length));
    return Array.from({ length: most }, (_, turn) =>
      each.flatMap(says => says.slice(turn, turn + 1))
    ).flat();
  };
  return { topics: [], asked: inTurn('asked'), told: inTurn('told') };
}

/** Whether someone asks something. */
export const isAsked = (text: string) => isQuestion(text, wordsOf(text));

/** What `replies` has for one thing someone said, if it has anything. */
export const answerFrom = (
  script: TeamScript,
  replies: TeamReplies,
  text: string,
  used: Map<TeamAnswer, number>
) => choose(replies, text, undefined, used, namedIn(script, text));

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
  posts: readonly VisitorPost[],
  made: readonly MadeChannel[] = []
): TimedAnswer[] {
  const repliesIn = new Map(Object.entries(script.replies));
  for (const channel of made)
    repliesIn.set(channel.id, madeReplies(script, channel));
  const people = new Map(script.people.map(person => [person.id, person]));
  const used = new Map<string, Map<TeamAnswer, number>>();
  const spells = new Set<Spell>(
    script.beats.flatMap(beat =>
      beat.kind === 'post' && beat.typing
        ? [
            {
              who: beat.who,
              from: (beat.at - beat.typing) * 1000,
              to: beat.at * 1000,
            },
          ]
        : []
    )
  );
  const answers = new Set<TimedAnswer>();
  /** The latest answer in each place, which its visitor's next post may take back. */
  const latest = new Map<
    string,
    { said: string[]; timed: TimedAnswer; takeBack: () => void }
  >();
  // Each post is read once, in order, and only an answer nobody has started to
  // type is ever taken back. That's what keeps one that has begun as it is.
  for (const post of [...posts].sort(byOrder)) {
    const replies = repliesIn.get(post.channel);
    if (!replies) continue;
    const thread = post.thread ?? (replies.inReplies ? post.id : undefined);
    const { who, channel, quotes, call } = post;
    const place = JSON.stringify([who, channel, thread, quotes, call]);
    const before = latest.get(place);
    const goesOn = before !== undefined && post.at < before.timed.typingFrom;
    if (goesOn) before.takeBack();
    const said = goesOn ? [...before.said, post.text] : [post.text];
    const text = said.join(' ');
    const named = namedIn(script, text);
    const counts = used.get(post.channel) ?? new Map<TeamAnswer, number>();
    used.set(post.channel, counts);
    const answer = choose(replies, text, thread, counts, named);
    if (!answer) continue;
    counts.set(answer, (counts.get(answer) ?? 0) + 1);
    const takes = typingTime(answer.text);
    const typingFrom = whenFree(
      [...spells],
      answer.who,
      post.at + PAUSE_TO_READ + (people.get(answer.who)?.slow ?? 0) * 1000,
      takes
    );
    const at = typingFrom + takes;
    const spell = { who: answer.who, from: typingFrom, to: at };
    spells.add(spell);
    const timed: TimedAnswer = {
      id: `${post.id}-answer`,
      who: answer.who,
      channel: post.channel,
      thread,
      quotes: post.quotes,
      text: answer.text,
      typingFrom,
      at,
      react: answer.react && { ...answer.react, at: at + PAUSE_TO_REACT },
    };
    answers.add(timed);
    latest.set(place, {
      said,
      timed,
      takeBack: () => {
        answers.delete(timed);
        spells.delete(spell);
        const left = (counts.get(answer) ?? 1) - 1;
        // An answer nobody gave is one the team still has to give.
        if (left > 0) counts.set(answer, left);
        else counts.delete(answer);
      },
    });
  }
  return [...answers];
}
