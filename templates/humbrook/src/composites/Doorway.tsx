import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Box, Button, Icon, Span, StatusRegion } from '@allxsmith/bestax-bulma';
import { KnockCard } from '../blocks/live-call';
import { clockTime } from '../blocks/message-feed';
import { focusIfLost } from '../blocks/lost-focus';
import {
  timeIn,
  useCalls,
  useMyTimeZone,
  useTeam,
  useTeamView,
} from '../blocks/scripted-team';
import { addressOf, callAddress, useHumbrook } from './humbrook';
import { readersOf, useAnswerKnock } from './useKnocks';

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
  const { me } = useTeam();
  const { knocks } = useTeamView();
  const { people } = useHumbrook();
  const answer = useAnswerKnock();
  const timeZone = useMyTimeZone();
  const waiting = knocks.filter(
    ({ to, state }) => to === me && state === 'waiting'
  );
  // Put off from here or from another page. What was before this opened isn't
  // news.
  const putOff = knocks.filter(
    ({ to, state }) => to === me && state === 'soon'
  );
  const [before] = useState(() => putOff.map(({ id }) => id));
  const byId = (id: string) => people.find(person => person.id === id)!;

  // The card takes its button with it, whether it was answered or ran out.
  const count = waiting.length;
  const hadRef = useRef(count);
  useEffect(() => {
    if (count < hadRef.current)
      focusIfLost(document.querySelector<HTMLElement>('h1[tabindex]'));
    hadRef.current = count;
  }, [count]);

  return (
    <>
      <StatusRegion
        items={[
          ...waiting.map(({ id, from, reason, at }) => ({
            id,
            text: `${byId(from).first} is knocking, at ${timeIn(at, timeZone)}: ${reason}`,
          })),
          ...putOff
            .filter(({ id }) => !before.includes(id))
            .map(({ id, from }) => ({
              id: `${id}-answered`,
              text: `${byId(from).first} will knock again in ten minutes.`,
            })),
        ]}
        describe={({ text }) => text}
      />
      <div className="live-call-knocks">
        {waiting.map(knock => (
          <KnockCard
            key={knock.id}
            from={byId(knock.from)}
            reason={knock.reason}
            minutes={knock.minutes}
            readers={readersOf(knock)}
            onAnswer={how => answer(knock, how)}
          />
        ))}
        {count === 0 && <InACall />}
      </div>
    </>
  );
}
