/**
 * One visit to the team: the clock everything runs on, what visitors have
 * done, and the line to this browser's other windows. Every window works out
 * the page from those three, so windows that agree on them show the same page.
 */
import { type VisitorPost } from './answers';
import { callAt } from './call';
import { after, browserClock, type TeamClock } from './clock';
import {
  firstMade,
  laterMark,
  laterVisit,
  openLink,
  type Held,
  type Link,
  type Note,
  type Visit,
} from './link';
import { callsAt, handsIn, partOf } from './callsNow';
import { thingIn } from './kept';
import type {
  CallNow,
  CallPart,
  KnockAnswer,
  KnockAsk,
  MadeChannel,
  TeamAttachment,
  TeamCall,
  TeamChannel,
  TeamDecision,
  TeamScript,
  TeamView,
} from './types';
import { partsIn, timelineOf, viewAt, type VisitorMark } from './view';

/** How often the page looks at the clock, in milliseconds. */
const LOOK = 250;
/**
 * The longest gap between two looks that counts. The browser's time runs on
 * while a laptop sleeps, and the visit goes on from where it was instead.
 */
const LONGEST_GAP = 5000;
/**
 * How long a window has to answer, in milliseconds, and how old a note may be
 * when it's heard. A browser freezes a tab left in the background, and the
 * notes it hears as it wakes are about a visit that has moved on.
 */
const ANSWER_WITHIN = 2000;
/** How long after the last key someone still counts as typing. */
const TYPING_LASTS = 4000;

/** A visit as an app keeps it, to go on with after a reload. It's plain data. */
export interface SavedVisit {
  /** How far it had got, in milliseconds. */
  at: number;
  posts: VisitorPost[];
  marks: VisitorMark[];
  /** The channels visitors made. */
  channels?: MadeChannel[];
}

export interface TeamOptions {
  script: TeamScript;
  /** The id of the person whose window this is. */
  me: string;
  /** The clock to run on. Left out, it's the browser's. */
  clock?: TeamClock;
  /** Names this window to the others. Left out, it's made up. */
  windowId?: string;
  /**
   * The visit to go on with, from `onSave`. Left out, it starts at the
   * script's `start`. If another window is open, its visit stands instead.
   */
  saved?: SavedVisit | (() => SavedVisit | undefined);
  /**
   * Hands over the visit to keep: at once when this window's visitor posts,
   * edits, reacts, makes a channel or starts again, and as they leave the
   * page. Keep it there and then, since the page may be about to close.
   */
  onSave?: (visit: SavedVisit) => void;
}

export interface Team {
  script: TeamScript;
  me: string;
  /** Starts the clock and joins this browser's other windows. Returns what stops both. */
  start: () => () => void;
  subscribe: (listener: () => void) => () => void;
  /** The messages, the people and who is typing. The same object until one of them changes. */
  getView: () => TeamView;
  /** The call now. With `isStill`, a line comes whole, at one loudness. */
  getCall: (isStill?: boolean) => CallNow;
  /** Every call that has opened, the ended ones too, as this window may show them. */
  getCalls: (isStill?: boolean) => TeamCall[];
  /** The time in the visit, to the second, in milliseconds since the epoch. */
  getTime: () => number;
  /**
   * Posts a message, and returns its id. Blank text posts nothing unless
   * something goes with it. What goes with it is kept in the visit, so an app
   * that keeps the visit in the browser makes sure a picture fits first.
   */
  post: (
    channel: string,
    text: string,
    options?: {
      thread?: string;
      attachments?: TeamAttachment[];
      /** The spoken line it answers, by the line's id. */
      quotes?: string;
      /** The call it's typed in, by its id. Only who can read that call sees it. */
      call?: string;
    }
  ) => string | undefined;
  /**
   * Makes a channel, in every window. Whoever is in it answers there as the
   * script's `anywhere` says. Give it an id no channel has: one that's taken
   * changes nothing.
   */
  addChannel: (channel: TeamChannel) => void;
  /** Tells the other windows this visitor is typing. Call it at each key. */
  setTyping: (channel: string, isTyping: boolean) => void;
  /** Raises or lowers this visitor's hand in the call, or in another by its id. */
  setHand: (isUp: boolean, callId?: string) => void;
  /**
   * Changes how someone is in a live call, or takes them out of it with null.
   * Left out, `who` is this window's person, who has one call to talk or
   * listen in at a time. Nobody lets themselves into a private call but a guest.
   */
  setPart: (callId: string, part: CallPart | null, who?: string) => void;
  /** Says something in a live call this visitor talks in, and returns its id. */
  say: (callId: string, text: string) => string | undefined;
  /** Knocks on someone's door, and returns the knock's id. */
  knock: (ask: KnockAsk) => string;
  /** Answers a knock that waits on this visitor's door. */
  answerKnock: (id: string, answer: KnockAnswer) => void;
  /** Takes back this visitor's knock, or the call it was put off to. */
  stopKnock: (id: string) => void;
  /** Keeps a knock on this visitor's door waiting, without asking for anything. */
  holdKnock: (id: string) => void;
  /** Lets this visitor's held knocks ask again. */
  releaseKnocks: () => void;
  /** Adds this visitor's reaction to a message, or takes it back. */
  react: (message: string, emoji: string) => void;
  /**
   * Changes the words of this visitor's own message. The team has answered
   * what it first said. Blank text, or someone else's message, changes nothing.
   */
  edit: (message: string, text: string) => void;
  /**
   * Confirms or declines something a call may have decided, by an id of the
   * app's own, or with null leaves it undecided again. Every visitor has the
   * same answer to it, and the last one stands.
   */
  setDecision: (
    id: string,
    what: Pick<TeamDecision, 'state' | 'owner'> | null
  ) => void;
  /**
   * Keeps something of the app's own in the visit, by a name for it, or with
   * null lets go of it. It's plain data, every window of the visit has it, and
   * the last thing kept by a name stands. The script's `rules` say what may be
   * kept and by whom, and what they refuse isn't.
   */
  keep: (key: string, value: unknown) => void;
  /** Goes back to the start, with what visitors did gone, in every window. */
  restart: () => void;
  /** How many times it has gone back to the start, from here or elsewhere. */
  getRestarts: () => number;
  pause: () => void;
  play: () => void;
}

const pauseKey = (script: TeamScript) => `scripted-team:${script.id}`;

function wasPaused(script: TeamScript): boolean {
  try {
    return localStorage.getItem(pauseKey(script)) === 'paused';
  } catch {
    // Storage is blocked, so each visit starts with the team at work.
    return false;
  }
}

function savePaused(script: TeamScript, isPaused: boolean) {
  try {
    if (isPaused) localStorage.setItem(pauseKey(script), 'paused');
    else localStorage.removeItem(pauseKey(script));
  } catch {
    // Storage is blocked or full, so the choice lasts as long as the visit.
  }
}

export function createTeam({
  script,
  me,
  clock = browserClock,
  windowId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
  saved,
  onSave,
}: TeamOptions): Team {
  const isGuest = script.people.some(({ id, isGuest }) => id === me && isGuest);
  const first = typeof saved === 'function' ? saved() : saved;
  const posts = new Map(first?.posts.map(post => [post.id, post]));
  const marks = new Map(first?.marks.map(mark => [mark.key, mark]));
  const made = new Map(first?.channels?.map(one => [one.id, one]));
  /** The other windows. */
  const others = new Map<
    string,
    {
      who: string;
      isVisible: boolean;
      typing: string | null;
      isSilent: boolean;
    }
  >();
  const listeners = new Set<() => void>();
  // Held until the page starts it, so a visit begins as it's first shown.
  let visit: Visit = {
    id: windowId,
    born: 0,
    rev: 0,
    by: windowId,
    at: first?.at ?? 0,
    since: 0,
    // Read now, so the first render has it and nothing says it as a change.
    isPaused: wasPaused(script),
    isHeld: true,
  };
  let isOpen = false;
  let hasLeft = false;
  let restarts = 0;
  /** When this window last said hello. */
  let joined = 0;
  /** What its visitor did since, which goes along into the visit it joins. */
  const nothing = (): Required<Omit<SavedVisit, 'at'>> => ({
    posts: [],
    marks: [],
    channels: [],
  });
  let early = nothing();
  let isVisible = false;
  let link: Link | null = null;
  let typing: string | null = null;
  let stopTyping: (() => void) | undefined;
  let stopLooking: (() => void) | undefined;
  let stopAsking: (() => void) | undefined;
  let lastLook = 0;
  let madeIds = 0;
  /** How far the visit has got, in milliseconds, as the page shows it. */
  let at = visit.at;

  /** The made channels, in the same order in every window. */
  const channels = () =>
    [...made.values()].sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
  const plan = () =>
    timelineOf(script, [...posts.values()], [...marks.values()], channels());
  let timeline = plan();
  const draw = () =>
    viewAt(script, timeline, at, {
      me,
      isPaused: visit.isPaused,
      isShared: link !== null,
      made: channels(),
      marks: [...marks.values()],
      typing: [...others.values()].flatMap(other =>
        other.typing && other.who !== me
          ? [{ who: other.who, channel: other.typing }]
          : []
      ),
      guests: guests(),
    });
  const guests = () =>
    script.people
      .filter(
        person =>
          person.isGuest &&
          ((isGuest && person.id === me) ||
            [...others.values()].some(({ who }) => who === person.id))
      )
      .map(({ id }) => id);
  let view = draw();
  let viewedAt = at;
  const calls = new Map<boolean, { key: string; call: CallNow }>();
  const allCalls = new Map<boolean, { key: string; calls: TeamCall[] }>();

  const isRunning = () => !visit.isPaused && !visit.isHeld;
  const reached = () =>
    isRunning() ? visit.at + Math.max(0, clock.now() - visit.since) : visit.at;

  const send = (
    note:
      | { kind: 'hello'; held: Held }
      | { kind: 'welcome'; to: string; held: Held }
      | { kind: 'post'; visitId: string; post: VisitorPost }
      | { kind: 'mark'; visitId: string; mark: VisitorMark }
      | { kind: 'channel'; visitId: string; channel: MadeChannel }
      | { kind: 'typing'; channel: string | null }
      | { kind: 'visit'; visit: Visit }
      | { kind: 'ask' }
      | { kind: 'here'; to: string }
      | { kind: 'bye' }
  ) =>
    link?.send({
      from: windowId,
      who: me,
      isVisible,
      sent: clock.now(),
      ...note,
    });

  const held = (): Held => ({
    visit,
    posts: [...posts.values()],
    marks: [...marks.values()],
    channels: channels(),
    typing,
  });

  const save = () =>
    onSave?.({
      at,
      posts: [...posts.values()],
      marks: [...marks.values()],
      ...(made.size > 0 && { channels: channels() }),
    });

  /** Tells the page. `hasChanged` is for a change the clock didn't make. */
  const tell = (hasChanged: boolean) => {
    const from = Math.min(viewedAt, at);
    const to = Math.max(viewedAt, at);
    if (
      hasChanged ||
      timeline.changes.some(change => from < change && change <= to)
    ) {
      view = draw();
      viewedAt = at;
    }
    if (hasChanged) {
      calls.clear();
      allCalls.clear();
    }
    listeners.forEach(listener => listener());
  };

  /** Changes the clock, here and in the other windows. */
  const changeVisit = (
    change: Partial<Pick<Visit, 'isPaused' | 'isHeld'>>,
    from = reached()
  ) => {
    visit = {
      ...visit,
      ...change,
      at: from,
      since: clock.now(),
      rev: visit.rev + 1,
      by: windowId,
    };
    send({ kind: 'visit', visit });
  };

  /** Brings `at` up to the clock. */
  const look = () => {
    const now = clock.now();
    const gap = now - lastLook;
    // With another window in view the visit may have gone on there, so this
    // one catches up and never takes the other back.
    const isAlone = ![...others.values()].some(other => other.isVisible);
    if (stopLooking && isAlone && (gap < 0 || gap > LONGEST_GAP))
      changeVisit({}, at);
    lastLook = now;
    at = reached();
  };

  /**
   * After the clock or the windows change: the visit waits while no window
   * shows it, and this window looks at the clock only while there's something
   * to see.
   */
  const settle = () => {
    const isSeen =
      isVisible || [...others.values()].some(other => other.isVisible);
    if (isVisible && visit.isHeld) changeVisit({ isHeld: false });
    else if (!isSeen && !visit.isHeld) changeVisit({ isHeld: true });
    at = reached();
    if (isVisible && isRunning()) {
      if (!stopLooking) {
        lastLook = clock.now();
        stopLooking = clock.every(LOOK, () => {
          look();
          tell(false);
        });
      }
    } else {
      stopLooking?.();
      stopLooking = undefined;
    }
  };

  const keepPosts = (given: readonly VisitorPost[]) => {
    for (const post of given) posts.set(post.id, post);
    timeline = plan();
  };
  const keepChannels = (given: readonly MadeChannel[] = []) => {
    for (const channel of given) {
      const known = made.get(channel.id);
      made.set(channel.id, known ? firstMade(known, channel) : channel);
    }
    timeline = plan();
  };
  const keepMark = (mark: VisitorMark) => {
    const known = marks.get(mark.key);
    marks.set(mark.key, known ? laterMark(known, mark) : mark);
    timeline = plan();
  };

  /**
   * Says hello to the windows already open, which answer with all they hold.
   * Its visit counts as new from now, so theirs is the one that stands.
   */
  const join = () => {
    joined = clock.now();
    early = nothing();
    visit = { ...visit, born: joined };
    send({ kind: 'hello', held: held() });
  };

  /** Lets go of all that visitors did. */
  const forget = () => {
    posts.clear();
    marks.clear();
    made.clear();
  };

  /** Takes in what another window holds, or leaves it for the other to do. */
  const merge = (theirs: Held) => {
    if (theirs.visit.id !== visit.id) {
      if (laterVisit(visit, theirs.visit) === visit) return;
      // What was posted in a visit goes with it.
      forget();
    }
    visit = laterVisit(visit, theirs.visit);
    keepChannels(theirs.channels);
    keepPosts(theirs.posts);
    theirs.marks.forEach(keepMark);
  };

  /** One more than anything done so far, by anyone. */
  const nextNth = () =>
    Math.max(0, ...[...marks.values()].map(({ nth }) => Number(nth) || 0)) + 1;

  /** Does again, in the visit joined, what its visitor did while joining. */
  const bringAlong = () => {
    at = reached();
    for (const channel of early.channels) {
      const again = { ...channel, at };
      keepChannels([again]);
      send({ kind: 'channel', visitId: visit.id, channel: again });
    }
    for (const post of early.posts) {
      const again = { ...post, at };
      keepPosts([again]);
      send({ kind: 'post', visitId: visit.id, post: again });
    }
    for (const mark of early.marks) {
      const rev = (marks.get(mark.key)?.rev ?? 0) + 1;
      const again = {
        ...mark,
        at,
        rev,
        nth: nextNth(),
        firstAt:
          mark.firstAt === undefined
            ? undefined
            : (marks.get(mark.key)?.firstAt ?? at),
      };
      keepMark(again);
      send({ kind: 'mark', visitId: visit.id, mark: again });
    }
    if (early.posts.length || early.marks.length || early.channels.length)
      save();
    early = nothing();
  };

  /**
   * Lets go of each other window that says nothing in the next while. One that
   * crashed said no goodbye, and this one may have slept through a goodbye.
   */
  const callRoll = () => {
    for (const other of others.values()) other.isSilent = true;
    stopAsking?.();
    stopAsking = after(clock, ANSWER_WITHIN, () => {
      for (const [id, { isSilent }] of others) if (isSilent) others.delete(id);
      settle();
      tell(true);
    });
  };

  const hear = (note: Note) => {
    if ('to' in note && note.to !== windowId) return;
    // Sent before this window said hello, so the answer to that covers it.
    if (note.sent < joined) return;
    if (clock.now() - note.sent > ANSWER_WITHIN) {
      callRoll();
      join();
      return;
    }
    if (stopLooking) look();
    if (note.kind === 'bye') others.delete(note.from);
    else {
      const { from, who, isVisible } = note;
      const typing =
        note.kind === 'typing'
          ? note.channel
          : note.kind === 'hello' || note.kind === 'welcome'
            ? note.held.typing
            : (others.get(from)?.typing ?? null);
      others.set(from, { who, isVisible, typing, isSilent: false });
    }
    if (note.kind === 'ask') send({ kind: 'here', to: note.from });
    // One sent before its window heard of a restart goes with the old visit.
    if (note.kind === 'post' && note.visitId === visit.id)
      keepPosts([note.post]);
    if (note.kind === 'channel' && note.visitId === visit.id)
      keepChannels([note.channel]);
    if (note.kind === 'mark' && note.visitId === visit.id) keepMark(note.mark);
    if (note.kind === 'visit' && note.visit.id === visit.id)
      visit = laterVisit(visit, note.visit);
    if (note.kind === 'hello' || note.kind === 'welcome') {
      const own = visit.id;
      merge(note.held);
      // An open window gives up its visit only for one that starts it again.
      if (visit.id !== own && note.kind === 'hello') restarts += 1;
      else if (visit.id !== own) bringAlong();
    }
    if (note.kind === 'hello')
      send({ kind: 'welcome', to: note.from, held: held() });
    settle();
    tell(true);
  };

  const setMark = (
    key: string,
    isOn: boolean,
    what: Partial<
      Omit<VisitorMark, 'key' | 'isOn' | 'at' | 'rev' | 'nth' | 'by'>
    > = {}
  ) => {
    look();
    const rev = (marks.get(key)?.rev ?? 0) + 1;
    const nth = nextNth();
    const mark = { key, who: me, isOn, ...what, at, rev, nth, by: windowId };
    marks.set(key, mark);
    timeline = plan();
    early.marks.push(mark);
    send({ kind: 'mark', visitId: visit.id, mark });
    save();
    tell(true);
  };

  /** Keeps and sends what this visitor wrote, said or did in a call. */
  const addPost = (
    what: Pick<
      VisitorPost,
      | 'channel'
      | 'text'
      | 'thread'
      | 'attachments'
      | 'quotes'
      | 'call'
      | 'sayIn'
    >
  ) => {
    look();
    setTypingIn(null);
    const post: VisitorPost = {
      id: `${windowId}-${++madeIds}`,
      who: me,
      ...what,
      at,
      sent: clock.now(),
    };
    keepPosts([post]);
    early.posts.push(post);
    send({ kind: 'post', visitId: visit.id, post });
    save();
    tell(true);
    return post.id;
  };

  /** A call by its id while it's live. */
  const liveCall = (id: string) => {
    look();
    const seconds = (one: { openedAt: number }) =>
      (script.start + at - one.openedAt) / 1000;
    return timeline.calls.find(
      call => call.id === id && seconds(call) >= 0 && seconds(call) < call.ends
    );
  };
  const partIn = (id: string, who: string) =>
    partOf(script, timeline, at, id, who, [...marks.values()], guests());
  const choosePart = (call: string, who: string, part: CallPart | null) => {
    setMark(`part:${call}:${who}`, part !== null, {
      who,
      part: { call, part },
    });
    // Whoever gets to talk has no need of the hand they put up for it.
    const key = call === script.call.id ? `hand:${who}` : `hand:${call}:${who}`;
    const { isOn, hand, firstAt } = marks.get(key) ?? {};
    if (part === 'talking' && isOn) setMark(key, false, { who, hand, firstAt });
  };

  /** A knock on this visitor's door that is still to be answered. */
  const waiting = (id: string) => {
    look();
    return draw().knocks.find(
      knock =>
        knock.id === id &&
        knock.to === me &&
        ['waiting', 'held'].includes(knock.state)
    );
  };
  const setDoor = (
    knock: string,
    does: NonNullable<VisitorMark['door']>['does'],
    key: string = does
  ) => setMark(`door:${knock}:${key}`, true, { door: { knock, does } });

  const setTypingIn = (channel: string | null) => {
    stopTyping?.();
    stopTyping =
      channel === null
        ? undefined
        : after(clock, TYPING_LASTS, () => setTypingIn(null));
    if (typing === channel) return;
    typing = channel;
    send({ kind: 'typing', channel });
  };

  const setPaused = (isPaused: boolean) => {
    if (visit.isPaused === isPaused) return;
    look();
    changeVisit({ isPaused }, at);
    savePaused(script, isPaused);
    settle();
    tell(true);
  };

  /**
   * A page the browser kept while it was away comes back with what it held
   * then. Other windows may have gone on, or started again, and closed since,
   * and this one saved all it had as it left, so what is kept now stands.
   */
  const catchUp = () => {
    if (!hasLeft || typeof saved !== 'function') return;
    const kept = saved();
    const hasDone = posts.size + marks.size + made.size > 0;
    if (!kept && hasDone) restarts += 1;
    // Nothing was ever kept, so the visit goes on as it was.
    if (!kept && !hasDone) return;
    forget();
    keepChannels(kept?.channels);
    keepPosts(kept?.posts ?? []);
    kept?.marks.forEach(keepMark);
    at = kept?.at ?? 0;
    // A visit of its own, so an open window's stands with its clock.
    visit = {
      ...visit,
      id: `${windowId}-${++madeIds}`,
      at,
      since: clock.now(),
    };
  };

  /** Shows the visit in this window, and joins the others. */
  const open = () => {
    if (isOpen) return;
    isOpen = true;
    catchUp();
    isVisible = document.visibilityState === 'visible';
    link = openLink(`${pauseKey(script)}:1`, hear);
    join();
    settle();
    tell(true);
  };

  /** Leaves it, for as long as the page is away. */
  const leave = () => {
    if (!isOpen) return;
    isOpen = false;
    hasLeft = true;
    if (stopLooking) look();
    // One out of sight may have missed what the others did since.
    if (isVisible) save();
    setTypingIn(null);
    stopAsking?.();
    isVisible = false;
    settle();
    send({ kind: 'bye' });
    link?.close();
    link = null;
    others.clear();
    tell(true);
  };

  const onVisibility = () => {
    if (!isOpen) return;
    if (stopLooking) look();
    if (isVisible) save();
    isVisible = document.visibilityState === 'visible';
    callRoll();
    send({ kind: 'ask' });
    settle();
    tell(true);
  };

  return {
    script,
    me,
    start: () => {
      open();
      document.addEventListener('visibilitychange', onVisibility);
      window.addEventListener('pagehide', leave);
      window.addEventListener('pageshow', open);
      return () => {
        document.removeEventListener('visibilitychange', onVisibility);
        window.removeEventListener('pagehide', leave);
        window.removeEventListener('pageshow', open);
        leave();
      };
    },
    subscribe: listener => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getView: () => view,
    getCall: (isStill = false) => {
      const { start } = script;
      // With what visitors did in it, and the script's own times otherwise.
      const call = timeline.calls[0];
      const seconds = (start + at - call.openedAt) / 1000;
      const key = seconds >= call.ends ? 'over' : String(Math.floor(at / LOOK));
      const known = calls.get(isStill);
      if (known?.key === key) return known.call;
      const now = callAt(call, seconds, {
        isStill,
        guests: guests(),
        parts: partsIn(script, call.id, [...marks.values()], guests()),
        hands: handsIn(script, call.id, [...marks.values()]),
      });
      calls.set(isStill, { key, call: now });
      return now;
    },
    getCalls: (isStill = false) => {
      const now = (script.start + at) / 1000;
      // With none live nothing in them moves, so the page isn't told to draw.
      const opened = timeline.calls.filter(call => call.openedAt / 1000 <= now);
      const isLive = opened.some(
        call => now < call.openedAt / 1000 + call.ends
      );
      const key = isLive ? String(Math.floor(at / LOOK)) : `-${opened.length}`;
      const known = allCalls.get(isStill);
      if (known?.key === key) return known.calls;
      const all = callsAt(script, timeline, at, {
        me,
        marks: [...marks.values()],
        guests: guests(),
        isStill,
      });
      allCalls.set(isStill, { key, calls: all });
      return all;
    },
    getTime: () => script.start + Math.floor(at / 1000) * 1000,
    post: (channel, text, { thread, attachments, quotes, call } = {}) => {
      if (!text.trim() && !attachments?.length) return undefined;
      return addPost({
        channel,
        text: text.trim(),
        thread,
        attachments,
        quotes,
        call,
      });
    },
    addChannel: ({ id, name, icon, about, members }) => {
      if (made.has(id) || script.channels.some(one => one.id === id)) return;
      look();
      const channel = { id, name, icon, about, members, at, by: windowId };
      keepChannels([channel]);
      early.channels.push(channel);
      send({ kind: 'channel', visitId: visit.id, channel });
      save();
      tell(true);
    },
    setTyping: (channel, isTyping) => setTypingIn(isTyping ? channel : null),
    setHand: (isUp, callId = script.call.id) => {
      look();
      const isMain = callId === script.call.id;
      const key = isMain ? `hand:${me}` : `hand:${callId}:${me}`;
      setMark(key, isUp, {
        hand: isMain ? undefined : callId,
        firstAt: marks.get(key)?.firstAt ?? at,
      });
    },
    setPart: (callId, part, who = me) => {
      const call = liveCall(callId);
      if (!call) return;
      const isIn = (id: string) => partIn(id, who) !== undefined;
      if (call.isPrivate && !isIn(callId) && !(isGuest && who === me)) return;
      if (part === partIn(callId, who) || (!part && !isIn(callId))) return;
      if (who === me && part && part !== 'reading')
        for (const { id, isKnock } of timeline.calls) {
          const now =
            id !== callId && liveCall(id) ? partIn(id, me) : undefined;
          if (now && now !== 'reading')
            choosePart(id, me, isKnock ? null : 'reading');
        }
      choosePart(callId, who, part);
    },
    say: (callId, text) => {
      const call = liveCall(callId);
      if (!call || !text.trim() || partIn(callId, me) !== 'talking')
        return undefined;
      return addPost({
        channel: call.channel,
        text: text.trim(),
        sayIn: callId,
      });
    },
    knock: ask => {
      const id = `${windowId}-${++madeIds}`;
      setMark(`knock:${id}`, true, { knock: { ...ask, id } });
      return id;
    },
    answerKnock: (id, answer) => {
      if (waiting(id)) setDoor(id, answer, 'answer');
    },
    stopKnock: id => {
      look();
      const knock = view.knocks.find(one => one.id === id);
      if (knock?.from === me && ['waiting', 'soon'].includes(knock.state))
        setDoor(id, 'stop');
    },
    holdKnock: id => {
      if (waiting(id)?.state === 'waiting') setDoor(id, 'hold');
    },
    releaseKnocks: () => {
      for (const { id, to, state } of view.knocks)
        if (to === me && state === 'held') setDoor(id, 'release');
    },
    react: (message, emoji) => {
      const isOn = view.messages
        .find(({ id }) => id === message)
        ?.reactions.find(reaction => reaction.emoji === emoji)
        ?.who.includes(me);
      setMark(JSON.stringify(['reaction', me, message, emoji]), !isOn, {
        reaction: { message, emoji },
      });
    },
    edit: (message, text) => {
      const mine = view.messages.find(({ id }) => id === message);
      if (mine?.who !== me || !text.trim() || mine.text === text.trim()) return;
      setMark(JSON.stringify(['edit', me, message]), true, {
        edit: { message, text: text.trim() },
      });
    },
    setDecision: (id, what) => {
      const key = JSON.stringify(['decision', id]);
      const known = marks.get(key);
      if (!what && !known?.isOn) return;
      setMark(key, what !== null, {
        decision: what ? { id, ...what } : known?.decision,
      });
    },
    keep: (key, value) => {
      look();
      const name = JSON.stringify(['kept', key]);
      const isOn = value !== null;
      const known = marks.get(name);
      if (!isOn && !known?.isOn) return;
      // The same thing kept again is the one that's there, from when it was.
      if (
        isOn &&
        known?.isOn &&
        JSON.stringify(known.kept?.value) === JSON.stringify(value)
      )
        return;
      const kept = { key, value: isOn ? value : known?.kept?.value };
      if (thingIn(script, { who: me, at }, kept)) setMark(name, isOn, { kept });
    },
    restart: () => {
      forget();
      early = nothing();
      restarts += 1;
      keepPosts([]);
      visit = {
        ...visit,
        id: `${windowId}-${++madeIds}`,
        // Of two visits the older stands, so the new one counts as begun just
        // before the one it takes the place of, and every window takes it up.
        born: visit.born - 1,
        at: 0,
        since: clock.now(),
      };
      at = 0;
      // Kept first, so a window that hears of it finds it there.
      save();
      send({ kind: 'hello', held: held() });
      tell(true);
    },
    getRestarts: () => restarts,
    pause: () => setPaused(true),
    play: () => setPaused(false),
  };
}
