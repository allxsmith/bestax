// What is playing, kept outside React so the player on a page and the bar
// under every page show the same thing, and a change of page doesn't stop
// it. A track with a `src` plays through an <audio> element. One without
// has no sound: a clock stands in for it, so a demo with no audio files
// still moves.
import type { ReactNode } from 'react';

export interface Chapter {
  /** Where it starts, in seconds. */
  at: number;
  title: string;
}

export interface Track {
  /** What tells one track from another. */
  id: string;
  title: string;
  /** A line with the title, such as who is on the episode. */
  subtitle?: string;
  /** Its length in seconds, shown before its audio has loaded. */
  duration: number;
  /** The audio file. Left out, the track plays silently against a clock. */
  src?: string;
  chapters?: Chapter[];
  /** A small picture for the bar, such as the episode's tile. */
  art?: ReactNode;
}

export interface PlayerState {
  track: Track | null;
  playing: boolean;
  /** Seconds from the start. */
  position: number;
  /** The track's length in seconds: the file's own once it is known. */
  duration: number;
  rate: number;
}

/** The speeds the speed button steps through. */
export const RATES = [1, 1.25, 1.5, 2, 0.75];

/** How often the stand-in clock moves, in milliseconds. */
const TICK = 250;

let state: PlayerState = {
  track: null,
  playing: false,
  position: 0,
  duration: 0,
  rate: 1,
};
let audio: HTMLAudioElement | null = null;
let clock: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<() => void>();

function set(next: Partial<PlayerState>) {
  state = { ...state, ...next };
  for (const listener of listeners) listener();
}

export const getState = () => state;

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const clamp = (seconds: number) =>
  Math.min(Math.max(seconds, 0), state.duration);

function stopClock() {
  if (clock !== null) clearInterval(clock);
  clock = null;
}

function startClock() {
  stopClock();
  clock = setInterval(() => {
    const position = state.position + (TICK / 1000) * state.rate;
    if (position >= state.duration) {
      stopClock();
      set({ position: state.duration, playing: false });
    } else {
      set({ position });
    }
  }, TICK);
}

function dropAudio() {
  if (!audio) return;
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  audio = null;
}

function makeAudio(track: Track) {
  const element = new Audio(track.src);
  element.preload = 'metadata';
  element.playbackRate = state.rate;
  // Each listener answers only while its element is the one playing, so a
  // track that was replaced can't move the next one.
  const mine = () => audio === element;
  element.addEventListener('timeupdate', () => {
    if (mine()) set({ position: element.currentTime });
  });
  element.addEventListener('durationchange', () => {
    if (mine() && Number.isFinite(element.duration))
      set({ duration: element.duration });
  });
  element.addEventListener('play', () => mine() && set({ playing: true }));
  element.addEventListener('pause', () => mine() && set({ playing: false }));
  element.addEventListener('ended', () => mine() && set({ playing: false }));
  return element;
}

/** Make a track the current one, at its start, without playing it. */
export function load(track: Track) {
  stopClock();
  dropAudio();
  set({ track, playing: false, position: 0, duration: track.duration });
  if (track.src && typeof Audio === 'function') audio = makeAudio(track);
}

export function play() {
  if (!state.track) return;
  if (state.position >= state.duration) seek(0);
  if (audio) {
    // A browser may refuse to play, and then the element fires no `play`,
    // so the state stays paused.
    void audio.play().catch(() => undefined);
  } else {
    set({ playing: true });
    startClock();
  }
}

export function pause() {
  if (audio) {
    audio.pause();
  } else {
    stopClock();
    set({ playing: false });
  }
}

/** Play the track, or pause it if it is the one playing. */
export function toggle(track?: Track) {
  if (track && track.id !== state.track?.id) {
    load(track);
    play();
  } else if (state.playing) {
    pause();
  } else {
    play();
  }
}

/** Move to a time, in seconds from the start. */
export function seek(seconds: number) {
  const position = clamp(seconds);
  if (audio) audio.currentTime = position;
  set({ position });
}

/** Move by some seconds, back with a negative number. */
export const skip = (seconds: number) => seek(state.position + seconds);

export function setRate(rate: number) {
  if (audio) audio.playbackRate = rate;
  set({ rate });
}

/** Step to the next speed in RATES. */
export const nextRate = () =>
  setRate(RATES[(RATES.indexOf(state.rate) + 1) % RATES.length]);

/** Stop, and forget the track, which takes the bar away. */
export function close() {
  stopClock();
  dropAudio();
  set({ track: null, playing: false, position: 0, duration: 0 });
}

/** A time as a clock shows it: 0:07, 18:42, 1:02:10. */
export function formatTime(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const rest = String(whole % 60).padStart(2, '0');
  return hours
    ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}`
    : `${minutes}:${rest}`;
}

/** The chapter a time falls in, by its place in the list, or -1 before the first. */
export function chapterAt(chapters: Chapter[], seconds: number) {
  let found = -1;
  chapters.forEach((chapter, index) => {
    if (chapter.at <= seconds) found = index;
  });
  return found;
}
