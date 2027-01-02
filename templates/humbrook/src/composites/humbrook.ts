import { createContext, useContext, type ReactNode } from 'react';
import type { FeedPerson } from '../blocks/message-feed';
import type { TeamMessage, TeamPerson } from '../blocks/scripted-team';
import { BOARD } from '../data/board';
import type { Reads, Seen } from '../data/keep';

/** What the app's layout holds for every page in it. */
export interface Humbrook {
  /** Everyone, with their picture, as the feed and the writing box take them. */
  people: FeedPerson[];
  person: (id: string) => TeamPerson | undefined;
  picture: (id: string) => ReactNode;
  /** How far each channel is read. */
  reads: Reads;
  markRead: (channel: string, at: number) => void;
  /** What was typed in each channel's box and not sent. */
  drafts: Record<string, string>;
  setDraft: (place: string, text: string) => void;
  /** Opens the command menu. */
  find: () => void;
  /** Opens one of the app's forms, in a dialog over the page. */
  openForm: (form: 'channel' | 'invite') => void;
  /** Whether this account may invite people to the team. */
  canInvite: boolean;
  /** Opens the form for a call, with who it's for if that's known. */
  knockOn: (person?: string) => void;
  /** Whether the calendar over the conversation is open. */
  isPickingDay: boolean;
  setIsPickingDay: (isOpen: boolean) => void;
  startAgain: () => void;
  /** What the visitor lets the team see of them. */
  seen: Seen;
  setSeen: (seen: Seen) => void;
  /** Whether the browser is keeping what they write. */
  isKept: () => boolean;
}

export const HumbrookContext = createContext<Humbrook | null>(null);

export function useHumbrook(): Humbrook {
  const humbrook = useContext(HumbrookContext);
  if (!humbrook) throw new Error('useHumbrook needs the AppLayout around it');
  return humbrook;
}

/** The address of a call. */
export const callAddress = (id: string) =>
  `/app/call/${encodeURIComponent(id)}`;

/**
 * The address of a channel, of the messages with one person, or of the
 * noticeboard.
 */
export function addressOf(channel: string) {
  // A private call someone planned isn't in any channel.
  if (!channel) return '/app/agenda';
  if (channel === BOARD) return '/app/noticeboard';
  return channel.startsWith('dm-')
    ? `/app/d/${channel.slice(3)}`
    : `/app/c/${channel}`;
}

/** The address of a message where it was written, its replies open. */
export const linkTo = ({
  id,
  channel,
  thread,
  call,
}: Pick<TeamMessage, 'id' | 'channel' | 'thread' | 'call'>) =>
  !channel
    ? call
      ? `${callAddress(call)}#${encodeURIComponent(id)}`
      : addressOf(channel)
    : `${addressOf(channel)}${thread && channel !== BOARD ? `/${encodeURIComponent(thread)}` : ''}?message=${encodeURIComponent(id)}`;
