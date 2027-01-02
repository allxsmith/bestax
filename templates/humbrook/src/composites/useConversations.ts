import { useMemo } from 'react';
import { namedIn } from '../blocks/message-feed';
import { useTeam, useTeamView } from '../blocks/scripted-team';
import { LAST_LOOK, ME } from '../data/script';
import { useHumbrook } from './humbrook';

/** What each channel holds that the visitor hasn't read, by its id. */
export function useUnread() {
  const { me } = useTeam();
  const { messages } = useTeamView();
  const { reads, people } = useHumbrook();
  return useMemo(() => {
    const mine = people.filter(({ id }) => id === me);
    const unread = new Map<string, { count: number; mentions: number }>();
    for (const { channel, thread, who, at, text } of messages) {
      if (thread || who === me || at <= (reads[channel] ?? LAST_LOOK)) continue;
      const { count, mentions } = unread.get(channel) ?? {
        count: 0,
        mentions: 0,
      };
      unread.set(channel, {
        count: count + 1,
        mentions: mentions + namedIn(text, mine).length,
      });
    }
    return unread;
  }, [messages, reads, people, me]);
}

/**
 * What the team sees of the visitor: nothing but that they're around, until
 * they choose to say more.
 */
export function useSeenAs() {
  const { person, seen } = useHumbrook();
  const words = { here: 'Around', quiet: 'Heads down', away: 'Away' };
  return {
    state: seen.state,
    now:
      seen.saysWhat && seen.state === 'here'
        ? (person(ME)?.now ?? words.here)
        : words[seen.state],
  };
}

/** Who someone is, for a line under their name: "Paint, Corrow". */
export function useAbout() {
  const { script } = useTeam();
  return (id: string) => {
    const person = script.people.find(one => one.id === id);
    const place = script.places.find(one => one.id === person?.place);
    return [person?.role, place?.name].filter(Boolean).join(', ');
  };
}
