import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Box, Button, Icon, Span, StatusRegion } from '@allxsmith/bestax-bulma';
import { KnockCard, type KnockAnswer } from '../blocks/live-call';
import { clockTime } from '../blocks/message-feed';
import { focusIfLost } from '../blocks/lost-focus';
import {
  timeIn,
  useCalls,
  useMyTimeZone,
  useTeam,
  useTeamView,
} from '../blocks/scripted-team';
import { directId } from '../data/direct';
import { addressOf, callAddress, useHumbrook } from './humbrook';

/** The way back to a call the visitor is in, from any other page. */
function InACall() {
  const { me } = useTeam();
  const calls = useCalls();
  const { pathname } = useLocation();
  const call = calls.findLast(
    one =>
      one.isLive &&
      one.canRead &&
      one.people.some(({ who, part }) => who === me && part !== 'reading')
  );
  if (!call) return null;
  // The call's own page, and the strip over its channel's feed, say it there.
  const there = [callAddress(call.id), addressOf(call.channel)];
  if (there.some(place => pathname.startsWith(place))) return null;
  return (
    <Box className="in-a-call" mb="0">
      <div>
        <div>{call.title}</div>
        <Span textSize="7">Live for {clockTime(call.seconds)}</Span>
      </div>
      <Button as={Link} to={callAddress(call.id)} color="primary" size="small">
        <Icon name="phone" size="small" />
        <span>Back to the call</span>
      </Button>
    </Box>
  );
}

/**
 * What comes to the visitor's door, on whichever page they are: each knock
 * that waits for them, and the way back to a call. This draws every knock.
 */
export function Doorway() {
  const { me, answerKnock } = useTeam();
  const { knocks } = useTeamView();
  const { people } = useHumbrook();
  const navigate = useNavigate();
  const timeZone = useMyTimeZone();
  const waiting = knocks.filter(
    ({ to, state }) => to === me && state === 'waiting'
  );
  const [answered, setAnswered] = useState<{ id: string; text: string }>();
  const byId = (id: string) => people.find(person => person.id === id)!;

  // The card takes its button with it, whether it was answered or ran out.
  const count = waiting.length;
  const hadRef = useRef(count);
  useEffect(() => {
    if (count < hadRef.current)
      focusIfLost(document.querySelector<HTMLElement>('h1[tabindex]'));
    hadRef.current = count;
  }, [count]);

  const answer = (id: string, from: string, how: KnockAnswer) => {
    answerKnock(id, how);
    if (how === 'now') void navigate(callAddress(id));
    if (how === 'writing')
      void navigate(addressOf(directId(from)), { state: { isWriting: true } });
    if (how === 'soon')
      setAnswered({
        id,
        text: `${byId(from).first} will knock again in ten minutes.`,
      });
  };

  return (
    <>
      <StatusRegion
        items={[
          ...waiting.map(({ id, from, reason, at }) => ({
            id,
            text: `${byId(from).first} is knocking, at ${timeIn(at, timeZone)}: ${reason}`,
          })),
          ...(answered
            ? [{ id: `${answered.id}-answered`, text: answered.text }]
            : []),
        ]}
        describe={({ text }) => text}
      />
      <div className="live-call-knocks">
        {waiting.map(({ id, from, reason, minutes, isPrivate }) => (
          <KnockCard
            key={id}
            from={byId(from)}
            reason={reason}
            minutes={minutes}
            readers={
              isPrivate ? 'only the two of you' : 'everyone there can read it'
            }
            onAnswer={how => answer(id, from, how)}
          />
        ))}
        {count === 0 && <InACall />}
      </div>
    </>
  );
}
