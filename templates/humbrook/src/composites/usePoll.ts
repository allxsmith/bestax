import { useTeam, useTeamTime, useTeamView } from '../blocks/scripted-team';
import { answersAt, pollsIn, saysOf, type Poll } from '../data/polls';
import { CORROW } from '../data/zones';
import type { PollRow } from './PollTable';
import { dayOf } from './days';

/** A question of days with the answers so far, from whoever asked it on. */
export function usePoll(
  id: string
): { poll: Poll; rows: PollRow[] } | undefined {
  const { kept } = useTeamView();
  const { me } = useTeam();
  const now = useTeamTime();
  const poll = pollsIn(kept).find(one => one.id === id);
  if (!poll) return undefined;
  const rows = [poll.asker, ...poll.who].map((who): PollRow => {
    // Whoever asks can come on any of the days they ask about.
    if (who === poll.asker || who === me)
      return { who, says: poll.days.map(() => 'yes') };
    return {
      who,
      says:
        answersAt(poll, who, kept) <= now
          ? poll.days.map(at => saysOf(who, dayOf(at, CORROW)))
          : undefined,
    };
  });
  return { poll, rows };
}
