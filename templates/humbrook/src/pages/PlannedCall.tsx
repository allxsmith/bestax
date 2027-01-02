import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import {
  Box,
  Button,
  Buttons,
  Dialog,
  EmptyState,
  Icon,
  Paragraph,
  Span,
  StatusRegion,
  Title,
} from '@allxsmith/bestax-bulma';
import { useCalls, useTeam, useTeamView } from '../blocks/scripted-team';
import { BothTimes, CallPlace } from '../composites/AgendaCard';
import { Face } from '../composites/Face';
import { TeamPage } from '../composites/TeamPage';
import { dayOf } from '../composites/days';
import { addressOf, useHumbrook } from '../composites/humbrook';
import { dayBeside, inCorrow, lengthOf, onDay } from '../composites/times';
import { keptBy } from '../composites/useAgenda';
import { useWaitsFor } from '../composites/useBigRoom';
import { useChannelName } from '../composites/useTeamData';
import {
  BIG,
  absentKey,
  offIn,
  offKey,
  plansIn,
  startKey,
  type Planned,
} from '../data/agenda';
import { roomName } from '../data/rooms';
import { CORROW } from '../data/zones';
import { BigRoom } from './BigRoom';
import { CallPage } from './CallPage';

/** A call that hasn't opened: when, who, where, and whose it is to start. */
function Ahead({ plan }: { plan: Planned }) {
  const team = useTeam();
  const { kept } = useTeamView();
  const { person } = useHumbrook();
  const nameOf = useChannelName();
  const isNew = Boolean(
    (useLocation().state as { isNew?: boolean } | null)?.isNew
  );
  const [isStopping, setIsStopping] = useState(false);
  const { id, title, at, minutes, channel, who, hosts, room = '' } = plan;
  const today = dayOf(team.getTime(), CORROW);
  const day = dayOf(at, CORROW);
  const isMine = hosts.includes(team.me);
  const isAbsent = keptBy(kept, absentKey(id)) === true;
  const host = person(hosts[0])?.first;
  const place = nameOf(channel);
  const waitsFor = useWaitsFor(plan);

  return (
    <TeamPage
      icon="calendar"
      name={title}
      about={`${dayBeside(day, today)} at ${inCorrow(at)}, for ${lengthOf(minutes)}`}
      backTo="/app/agenda"
    >
      <div className="planned-call">
        {isNew && (
          <Paragraph className="live-call-note is-boxed" mb="4">
            <Icon name="check" size="small" />
            <span>
              It’s on the agenda
              {channel ? `, and ${place} has a message about it` : ''}.
            </span>
          </Paragraph>
        )}
        <Box mb="4">
          <Title as="h2" textSize="5" mb="1">
            {dayBeside(day, today)}
          </Title>
          <BothTimes at={at} />
          <dl className="planned-facts">
            <dt>How long</dt>
            <dd>{lengthOf(minutes)}</dd>
            {roomName(room) && (
              <>
                <dt>Room</dt>
                <dd>{roomName(room)}</dd>
              </>
            )}
            <dt>Read in</dt>
            <dd>
              {channel ? (
                <Link to={addressOf(channel)}>
                  <CallPlace channel={channel} />
                </Link>
              ) : (
                <>
                  <CallPlace channel={channel} />, by whoever is in it
                </>
              )}
            </dd>
            <dt>Who</dt>
            <dd>
              <ul className="planned-people">
                {[...new Set(who)].map(one => (
                  <li key={one}>
                    <Face id={one} size={28} />
                    {one === team.me ? 'You' : person(one)?.first}
                  </li>
                ))}
              </ul>
            </dd>
          </dl>
        </Box>
        {isMine ? (
          <>
            <Buttons mb="2">
              <Button
                color="primary"
                disabled={waitsFor !== undefined}
                onClick={() => team.keep(startKey(id), true)}
              >
                <Icon name="door-open" size="small" />
                <Span>Start it now</Span>
              </Button>
              <Button onClick={() => setIsStopping(true)}>Call it off</Button>
            </Buttons>
            <Paragraph className="is-quiet" textSize="7" aria-live="polite">
              {waitsFor
                ? `It opens as soon as ${person(waitsFor)?.first}’s other call is over.`
                : `It opens by itself ${onDay(day, today)} at ${inCorrow(at)}.`}{' '}
              You choose how you come in.
            </Paragraph>
          </>
        ) : (
          <>
            <Buttons mb="2">
              <Button onClick={() => team.keep(absentKey(id), !isAbsent)}>
                {isAbsent ? 'I can make it after all' : 'Can’t make it'}
              </Button>
            </Buttons>
            <Paragraph className="is-quiet" textSize="7">
              {host} opens it {onDay(day, today)} at {inCorrow(at)}.
              {isAbsent && ` You’ve told ${host} you can’t make it.`}
            </Paragraph>
          </>
        )}
      </div>
      {isStopping && (
        <Dialog
          isOpen
          portal
          icon={null}
          title={`Call off ${title}?`}
          message={
            channel
              ? `It comes off the agenda, and ${place} is told.`
              : 'It comes off everyone’s agenda.'
          }
          confirmText="Call it off"
          cancelText="Keep it"
          type="danger"
          onConfirm={() => team.keep(offKey(id), true)}
          onCancel={() => setIsStopping(false)}
        />
      )}
      <StatusRegion
        items={isAbsent ? [{ id }] : []}
        describe={() => `You’ve told ${host} you can’t make it.`}
      />
    </TeamPage>
  );
}

function CalledOff() {
  return (
    <TeamPage
      icon="calendar-xmark"
      name="This call is off"
      about="It won’t open"
      backTo="/app/agenda"
    >
      <EmptyState
        icon={<Icon name="calendar-xmark" />}
        title="You called it off"
        description="It’s gone from the agenda."
      >
        <Buttons isCentered>
          <Button as={Link} to="/app/agenda/plan">
            Plan another
          </Button>
          <Button as={Link} to="/app/agenda" color="ghost">
            Back to the agenda
          </Button>
        </Buttons>
      </EmptyState>
    </TeamPage>
  );
}

/** A call at its address: planned, on now, or over. */
export function CallRoute() {
  const { call: id = '' } = useParams();
  const { kept } = useTeamView();
  const call = useCalls().find(one => one.id === id);
  const plan = plansIn(kept).find(one => one.id === id);
  if (plan?.id === BIG && (!call || call.isLive))
    return <BigRoom plan={plan} call={call} />;
  if (call) return <CallPage />;
  if (plan) return <Ahead key={plan.id} plan={plan} />;
  return offIn(kept).has(id) ? <CalledOff /> : <CallPage />;
}
