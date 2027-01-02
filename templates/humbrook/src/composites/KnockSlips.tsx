import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '@allxsmith/bestax-bulma';
import { KnockSlip } from '../blocks/live-call';
import {
  timeIn,
  useMyTimeZone,
  useTeam,
  useTeamView,
} from '../blocks/scripted-team';
import { directId } from '../data/direct';
import { callAddress, useHumbrook } from './humbrook';

/** Where the last knock between the visitor and someone has got to. */
export function KnockSlips({ with: other }: { with: string }) {
  const navigate = useNavigate();
  const { me, getTime, stopKnock } = useTeam();
  const { knocks, messages } = useTeamView();
  const { person } = useHumbrook();
  const timeZone = useMyTimeZone();
  const knock = knocks.findLast(
    ({ from, to }) => from === other || to === other
  );
  const isMine = knock?.from === me;

  // Someone who waits here goes in as the door opens.
  const waitedRef = useRef<string>(undefined);
  const { id, state } = knock ?? {};
  useEffect(() => {
    if (isMine && state === 'now' && waitedRef.current === id && id)
      void navigate(callAddress(id));
    waitedRef.current = state === 'waiting' ? id : undefined;
  }, [id, state, isMine, navigate]);

  if (!knock) return null;
  const { reason, minutes, isPrivate } = knock;
  const first = person(other)?.first;
  const about = `${minutes} minutes, ${isPrivate ? 'only the two of you' : 'and the channel can read it'}.`;
  const stop = (text: string) => (
    <Button size="small" onClick={() => stopKnock(knock.id)}>
      {text}
    </Button>
  );
  if (isMine && knock.state === 'waiting')
    return (
      <KnockSlip
        reason={reason}
        isWaiting
        text={`Knocking on ${first}’s door. ${about}`}
      >
        {stop('Stop knocking')}
      </KnockSlip>
    );
  if (knock.state === 'soon' && (knock.againAt ?? 0) > getTime())
    return (
      <KnockSlip
        reason={reason}
        icon="clock"
        text={`${first} will knock at ${timeIn(knock.againAt ?? 0, timeZone)}. ${about}`}
      >
        {isMine && stop('Not needed now')}
      </KnockSlip>
    );
  const hasWritten = messages.some(
    ({ channel, who, at }) =>
      channel === directId(other) &&
      who === me &&
      at > (knock.answeredAt ?? Infinity)
  );
  if (knock.state === 'writing' && !hasWritten)
    return (
      <KnockSlip
        reason={reason}
        icon="pen"
        text={
          isMine
            ? `${first} asked for it in writing.`
            : `${first} knocked at ${timeIn(knock.at, timeZone)}. You said you’d answer in writing.`
        }
      />
    );
  return null;
}
