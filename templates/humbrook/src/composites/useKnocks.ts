// The knocks on the visitor's door. They show in more than one place, and an
// answer given in one of them is the answer in all.
import { useMemo } from 'react';
import { useNavigate } from 'react-router';
import type { KnockAnswer } from '../blocks/live-call';
import { useTeam, useTeamView, type TeamKnock } from '../blocks/scripted-team';
import { directId } from '../data/direct';
import { addressOf, callAddress } from './humbrook';

/** Who could read the call it would open. */
export const readersOf = ({ isPrivate }: TeamKnock) =>
  isPrivate ? 'only the two of you' : 'everyone there can read it';

/** The knocks still to be answered, and the held ones, which wait quietly. */
export function useWaitingKnocks(): TeamKnock[] {
  const { me } = useTeam();
  const { knocks } = useTeamView();
  return useMemo(
    () =>
      knocks.filter(
        ({ to, state }) => to === me && ['waiting', 'held'].includes(state)
      ),
    [knocks, me]
  );
}

/** Answers a knock, and goes where the answer leads. */
export function useAnswerKnock() {
  const { answerKnock } = useTeam();
  const navigate = useNavigate();
  return ({ id, from }: TeamKnock, how: KnockAnswer) => {
    answerKnock(id, how);
    if (how === 'now') void navigate(callAddress(id));
    if (how === 'writing')
      void navigate(addressOf(directId(from)), { state: { isWriting: true } });
  };
}
