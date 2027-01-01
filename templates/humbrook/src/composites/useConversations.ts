import { useMemo } from 'react';
import { namedIn } from '../blocks/message-feed';
import { useTeam, useTeamView } from '../blocks/scripted-team';
import { LAST_LOOK } from '../data/script';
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

/** Who someone is, for a line under their name: "Paint, Corrow". */
export function useAbout() {
  const { script } = useTeam();
  return (id: string) => {
    const person = script.people.find(one => one.id === id);
    const place = script.places.find(one => one.id === person?.place);
    return [person?.role, place?.name].filter(Boolean).join(', ');
  };
}
