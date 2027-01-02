// What the pages beside the channels read from the team, each in one place.
import { useMemo } from 'react';
import {
  timeIn,
  useCalls,
  useMyTimeZone,
  useTeam,
  useTeamView,
  type TeamAttachment,
  type TeamMessage,
} from '../blocks/scripted-team';
import { clockTime } from '../blocks/message-feed';
import { BOARD } from '../data/board';
import { directWith } from '../data/direct';
import { NEEDS, type Need } from '../data/needs';
import type { Findable } from '../data/search';
import { addressOf, callAddress, linkTo, useHumbrook } from './humbrook';
import { useAbout } from './useConversations';
import { useWaitingKnocks } from './useKnocks';
import { counted, plain, sizeOf, whenSaid } from './words';

/** The channels and the direct messages. */
export const useChannels = () => useTeam().script.channels;

/** What a channel is called in a sentence: "Dealers", or "your messages". */
export function useChannelName() {
  const channels = useChannels();
  const { person } = useHumbrook();
  return (id: string) => {
    if (id === BOARD) return 'the noticeboard';
    if (!id) return 'a private call';
    const other = directWith(id);
    return other
      ? `your messages with ${person(other)?.first ?? 'someone'}`
      : (channels.find(channel => channel.id === id)?.name ?? 'a channel');
  };
}

export interface Waiting extends Need {
  about: TeamMessage;
  /** What the visitor answered, once they have. */
  answer?: string;
}

/** What is asked of the visitor, with their answers. */
export function useNeeds(): Waiting[] {
  const { me } = useTeam();
  const { messages } = useTeamView();
  return useMemo(
    () =>
      NEEDS.flatMap(need => {
        const about = messages.find(({ id }) => id === need.message);
        if (!about) return [];
        // A reply to it answers it, and so does the same said outside them, to
        // the one who asked.
        const answer = messages.find(
          ({ who, channel, thread, at, text }) =>
            who === me &&
            (thread === about.id ||
              (channel === about.channel &&
                !thread &&
                at > about.at &&
                need.answers?.test(text)))
        )?.text;
        return [{ ...need, about, answer }];
      }),
    [messages, me]
  );
}

/** How many of them still wait, with the knocks. */
export function useWaiting() {
  const needs = useNeeds();
  const knocks = useWaitingKnocks();
  return (
    knocks.length + needs.filter(({ answer }) => answer === undefined).length
  );
}

export type FileKind = 'document' | 'picture' | 'table';

/** Something someone shared, and the message it came with. */
export interface SharedFile {
  id: string;
  kind: FileKind;
  name: string;
  /** "2.4 MB", or what it is where a size says nothing. */
  detail: string;
  size: number;
  icon: string;
  /** What to draw in the icon's place. */
  picture?: string;
  who: string;
  channel: string;
  at: number;
  to: string;
}

const KINDS: Record<string, { kind: FileKind; icon: string }> = {
  pdf: { kind: 'document', icon: 'file-pdf' },
  docx: { kind: 'document', icon: 'file-word' },
  csv: { kind: 'table', icon: 'file-csv' },
  svg: { kind: 'picture', icon: 'file-image' },
};

function aboutFile(item: TeamAttachment) {
  if (item.kind === 'picture')
    return {
      kind: 'picture' as const,
      icon: 'image',
      picture: item.picture,
      name: item.alt || 'A picture',
      detail: 'Picture',
      size: 0,
    };
  if (item.kind === 'code') {
    const lines = item.code.trimEnd().split('\n').length;
    return {
      kind: 'table' as const,
      icon: 'file-code',
      name: item.name,
      detail: `${lines} lines`,
      size: item.code.length,
    };
  }
  const ending = item.name.split('.').at(-1)?.toLowerCase() ?? '';
  return {
    ...(KINDS[ending] ?? { kind: 'document' as const, icon: 'file' }),
    name: item.name,
    detail: sizeOf(item.size),
    size: item.size,
  };
}

/** Everything shared with a message, the newest first. */
export function useFiles(): SharedFile[] {
  const { messages } = useTeamView();
  return useMemo(
    () =>
      messages
        .flatMap(message =>
          (message.attachments ?? []).map((item, index) => ({
            ...aboutFile(item),
            id: `${message.id}-${index}`,
            who: message.who,
            channel: message.channel,
            at: message.at,
            to: linkTo(message),
          }))
        )
        .reverse(),
    [messages]
  );
}

/** A sentence said in a call. */
interface Said {
  id: string;
  who: string;
  text: string;
  channel: string;
  call: string;
  callId: string;
  /** Seconds into it. */
  from: number;
  at: number;
}

/**
 * What has been said so far, in the calls the visitor can read. A sentence
 * counts once it's over. A call they can't read has no lines, and nothing
 * leads to one.
 */
export function useSaid(): Said[] {
  const calls = useCalls();
  const over = calls.flatMap(call =>
    call.lines.filter(({ isOver }) => isOver).map(line => ({ line, call }))
  );
  // A live call changes several times a second, and what was said only as a
  // sentence ends.
  const key = over.map(({ line }) => line.id).join(' ');
  return useMemo(
    () =>
      over
        .map(({ line: { id, who, text, from }, call }) => ({
          id,
          who,
          text,
          channel: call.channel,
          call: call.title ?? 'a call',
          callId: call.id,
          from,
          at: call.openedAt + from * 1000,
        }))
        .sort((a, b) => a.at - b.at),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key]
  );
}

/** What a search finds, as the page shows it. */
export interface Found extends Findable {
  to: string;
  /** The line under it: who, where and when. */
  where: string;
  icon?: string;
  picture?: string;
}

/** Everything a search looks through, as it grows. */
export function useFindables(): Found[] {
  const { script, me, getTime } = useTeam();
  const { messages } = useTeamView();
  const files = useFiles();
  const said = useSaid();
  const nameOf = useChannelName();
  const about = useAbout();
  const timeZone = useMyTimeZone();
  const { people } = useHumbrook();

  return useMemo(() => {
    const now = getTime();
    const first = (id: string) =>
      id === me ? 'You' : (people.find(one => one.id === id)?.first ?? id);
    const when = (at: number) => whenSaid(at, now, timeZone);
    return [
      ...messages
        .filter(({ text }) => text.trim())
        .map((message): Found => ({
          id: message.id,
          kind: 'message',
          text: plain(message.text),
          who: message.who,
          channel: message.channel,
          at: message.at,
          to: linkTo(message),
          where: `${first(message.who)} in ${nameOf(message.channel)}, ${when(message.at)}`,
        })),
      ...said.map(
        ({ id, who, text, channel, call, callId, from, at }): Found => ({
          id,
          kind: 'said',
          text,
          who,
          channel,
          at,
          to: channel
            ? `${addressOf(channel)}?line=${encodeURIComponent(id)}`
            : `${callAddress(callId)}#${encodeURIComponent(id)}`,
          where: `${first(who)}, ${clockTime(from)} into ${call}, ${nameOf(channel)}, ${when(at)}`,
        })
      ),
      ...files.map(
        ({ id, name, detail, icon, picture, who, channel, at, to }): Found => ({
          id,
          kind: 'file',
          text: name,
          who,
          channel,
          at,
          to,
          icon,
          picture,
          where: `${detail}. ${first(who)} in ${nameOf(channel)}, ${when(at)}`,
        })
      ),
      ...script.people
        .filter(({ id, isGuest }) => id !== me && !isGuest)
        .map(({ id, name }): Found => ({
          id,
          kind: 'person',
          text: name,
          more: about(id),
          who: id,
          at: 0,
          to: addressOf(`dm-${id}`),
          where: about(id),
        })),
    ];
    // The names and the places are the same for as long as the team is.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, said, files, people, timeZone]);
}

/** The time in someone's place, and how far it is from the visitor's. */
export function zoneNote(now: number, zone: string, mine: string) {
  const minutes = (timeZone: string) => {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      month: 'numeric',
      year: 'numeric',
    }).formatToParts(now);
    const part = (type: string) =>
      Number(parts.find(one => one.type === type)?.value);
    return (
      Date.UTC(
        part('year'),
        part('month') - 1,
        part('day'),
        part('hour'),
        part('minute')
      ) / 60_000
    );
  };
  const apart = minutes(zone) - minutes(mine);
  const hours = Math.abs(apart) / 60;
  return {
    time: timeIn(now, zone),
    note: apart
      ? `${counted(hours)} ${hours === 1 ? 'hour' : 'hours'} ${apart < 0 ? 'behind' : 'ahead of'} you`
      : 'Your time',
  };
}
