import { useMemo } from 'react';
import type { FeedCall } from '../blocks/message-feed';
import { useTeamView, type TeamDecision } from '../blocks/scripted-team';
import { JOT_NOTES, type JotDecision, type JotNotes } from '../data/jot';

/** Something Jot says was decided, and what people made of it. */
export interface CallDecision extends Omit<JotDecision, 'owner'> {
  owner: string;
  /** Left out, nobody has said. */
  settled?: TeamDecision;
}

export interface CallNotes extends Omit<JotNotes, 'decisions'> {
  /** The ids of its decisions, in the order Jot wrote them. */
  order: string[];
  /** Nobody has confirmed or declined these, so none of them counts. */
  waiting: CallDecision[];
  confirmed: CallDecision[];
  declined: CallDecision[];
}

/**
 * What Jot wrote about a call, if it wrote anything. What nobody got to say in
 * it, since people joined in and it ran out of time, is left out.
 */
export function useCallNotes({
  id: call,
  lines,
}: Pick<FeedCall, 'id' | 'lines'>): CallNotes | undefined {
  const { decisions: settled } = useTeamView();
  return useMemo(() => {
    const notes = JOT_NOTES.find(one => one.call === call);
    if (!notes) return undefined;
    const wasSaid = ({ line }: { line: string }) =>
      lines.some(({ id }) => id === line);
    const decisions: CallDecision[] = notes.decisions
      .filter(wasSaid)
      .map(one => {
        const said = settled.find(({ id }) => id === one.id);
        return { ...one, owner: said?.owner ?? one.owner, settled: said };
      });
    const those = (state?: TeamDecision['state']) =>
      decisions.filter(one => one.settled?.state === state);
    return {
      ...notes,
      catchUps: notes.catchUps.filter(wasSaid),
      order: decisions.map(({ id }) => id),
      waiting: those(),
      confirmed: those('confirmed'),
      declined: those('declined'),
    };
  }, [call, lines, settled]);
}
