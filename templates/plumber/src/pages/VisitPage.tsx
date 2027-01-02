import { useCallback, useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router';
import {
  Button,
  Checkbox,
  Container,
  Flex,
  Icon,
  Loader,
  Paragraph,
  Timeline,
} from '@allxsmith/bestax-bulma';
import { focusIfLost } from '../blocks/lost-focus';
import { Bill } from '../composites/Bill.tsx';
import { ChangeTime } from '../composites/ChangeTime.tsx';
import { PageHead } from '../composites/PageHead.tsx';
import { Panel } from '../composites/Panel.tsx';
import { between, clockTime, inWords, listed, onDay } from '../format.ts';
import { billFor, jobsOf } from '../prices.ts';
import { firstName, PHONE, PHONE_LINK, plumberOf } from '../site.ts';
import { useLoaded } from '../useLoaded.ts';
import { visits } from '../visits/index.ts';
import type { Round, Visit } from '../visits/types.ts';

const MINUTE = 60_000;
const count = (number: number, word: string) =>
  `${inWords(number)} ${word}${number === 1 ? '' : 's'}`;

/** How far off the van is, worked out from its round. */
function wayOff({ at, stops }: Round) {
  const you = stops.find(({ state }) => state === 'you');
  if (!you) return null;
  return {
    stops: stops.filter(({ state }) => state === 'here' || state === 'next')
      .length,
    minutes: Math.round((+you.time - +at) / MINUTE),
    time: clockTime(you.time),
  };
}

const capital = (word: string) => word[0].toUpperCase() + word.slice(1);

const jobsIn = ({ jobs, note }: Visit) =>
  listed(jobsOf(jobs).map(({ name }) => name)) || note;

/** The stops before yours, each by its part of town. */
const Afternoon = ({ visit, round }: { visit: Visit; round: Round }) => (
  <Panel title={`${capital(plumberOf(visit.slot.plumber).their)} afternoon`}>
    <Timeline
      titleAs="h3"
      className="round"
      active={round.stops.findIndex(({ state }) => state === 'here')}
    >
      {round.stops.map(({ id, time, place, note, state }) => (
        <Timeline.Item
          key={id}
          title={place}
          time={clockTime(time)}
          dateTime={`${time.getHours()}:${String(time.getMinutes()).padStart(2, '0')}`}
          className={`is-${state}`}
        >
          <Paragraph>{state === 'you' ? jobsIn(visit) : note}</Paragraph>
        </Timeline.Item>
      ))}
    </Timeline>
    <Paragraph className="quiet">
      You see the part of town, never somebody else’s address.
    </Paragraph>
  </Panel>
);

/** A visit that is booked: the van on its day, and the details before it. */
function OneVisit({ id }: { id: string }) {
  const load = useCallback(async () => {
    const visit = await visits.find(id);
    return { visit, round: visit && (await visits.where(id)) };
  }, [id]);
  const { value, hasFailed, failures, reload, put } = useLoaded(load);
  const [isChanging, setIsChanging] = useState(false);

  // The button that booked it, or tried again, has gone, so the focus goes to
  // the page's name, and that's so when there's no such visit too.
  const { state } = useLocation() as { state: { isNew?: boolean } | null };
  const isHere = Boolean(value);
  useEffect(() => {
    if (isHere && (state?.isNew || failures))
      focusIfLost(document.querySelector<HTMLElement>('main h1'));
  }, [isHere, state, failures]);

  if (!value)
    return (
      <Container className="plain">
        {hasFailed ? (
          <>
            <PageHead title="We can’t see your visit right now">
              It’s still booked. Try again, or call {PHONE}.
            </PageHead>
            {/* A new one each time, so a second failure is told too. */}
            <Paragraph key={failures} role="alert" visibility="sr-only">
              We can’t see your visit right now.
            </Paragraph>
            <Button color="primary" onClick={() => void reload()}>
              Try again
            </Button>
          </>
        ) : (
          <Flex alignItems="center" gap="3" py="6">
            <Loader aria-label="Finding your visit" />
            <span>Finding your visit</span>
          </Flex>
        )}
      </Container>
    );

  const { visit, round } = value;
  if (!visit)
    return (
      <Container className="plain">
        <PageHead title="We can’t find that visit">
          The demo forgets its bookings when the page reloads. With a real
          diary, call {PHONE} and we’ll look it up.
        </PageHead>
      </Container>
    );

  const plumber = plumberOf(visit.slot.plumber);
  const name = firstName(plumber);
  const off = round && wayOff(round);
  const before = [...new Set(jobsOf(visit.jobs).map(job => job.before))];
  return (
    <Container className="plain">
      {off ? (
        <PageHead
          title={`${name} is ${count(off.stops, 'stop')} away, and about ${off.minutes} minutes`}
        >
          That makes it about {off.time}. You booked {between(visit.slot)}.
        </PageHead>
      ) : (
        <PageHead
          title={`${name} is coming ${onDay(visit.slot.start)}, ${between(visit.slot)}`}
        >
          On the day, this page shows how many stops away {plumber.they} is.
        </PageHead>
      )}
      <div className="visit">
        {round ? (
          <Afternoon visit={visit} round={round} />
        ) : (
          <Panel title="What you booked">
            <Paragraph>{jobsIn(visit)}</Paragraph>
            <Paragraph>
              {visit.address}, {visit.town}
            </Paragraph>
            <Bill {...billFor(visit.jobs)} />
          </Panel>
        )}
        <div>
          <Panel title={plumber.name}>
            <Paragraph>
              Plumber for {plumber.years} years. {capital(plumber.they)}’ll show
              you {plumber.their} card at the door.
            </Paragraph>
            <div className="do">
              <Button as="a" href={PHONE_LINK} color="primary">
                <Icon name="phone" size="small" />
                <span>Call {name}</span>
              </Button>
              <Button className="is-soft" onClick={() => setIsChanging(true)}>
                Change the time
              </Button>
            </div>
          </Panel>
          {before.length > 0 && (
            <Panel title={`Before ${plumber.they} comes`}>
              <div className="before">
                {before.map(text => (
                  <Checkbox key={text}>{text}</Checkbox>
                ))}
              </div>
            </Panel>
          )}
        </div>
      </div>
      {isChanging && (
        <ChangeTime
          visit={visit}
          onClose={() => setIsChanging(false)}
          onMoved={moved => {
            put({ visit: moved, round: null });
            void reload();
          }}
        />
      )}
    </Container>
  );
}

/** The visit in the address. Another one starts afresh, with nothing of the last. */
export function VisitPage() {
  const { id = '' } = useParams();
  return <OneVisit key={id} id={id} />;
}
