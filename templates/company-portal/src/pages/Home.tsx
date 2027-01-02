import { useState } from 'react';
import { Link } from 'react-router';
import {
  Button,
  Buttons,
  Icon,
  Paragraph,
  Span,
  StatusRegion,
  Title,
} from '@allxsmith/bestax-bulma';
import { Sign } from '../composites/Sign';
import { glazeClass } from '../composites/Art';
import { Face } from '../composites/Face';
import { FloorCard } from '../composites/FloorCard';
import { FloorStrip } from '../composites/FloorStrip';
import { sayIt, useSay, useTitle } from '../composites/hooks';
import { Lead, Side } from '../composites/NewsCards';
import { Card, Heading } from '../composites/Parts';
import { NOW_WORDS } from '../data/clock';
import type { FloorId } from '../data/floors';
import {
  EVERYONE,
  IN_TODAY,
  ME,
  PEOPLE,
  firstName,
  me,
  personOf,
} from '../data/people';
import { sayHello, useStore } from '../data/store';
import { DAY, NEW_HERE } from '../data/work';

const QUICK = [
  ['umbrella-beach', 'Book time off', '/time-off'],
  ['laptop', 'Ask IT', '/requests?for=it'],
  ['location-dot', 'Book a room', '/spaces?what=room'],
  ['receipt', 'Pay slips', '/pay'],
  ['heart', 'Benefits', '/pay#benefits'],
  ['truck', 'Send a sample', '/requests?for=dispatch'],
] as const;

export function Home() {
  useTitle();
  const state = useStore();
  const [floor, setFloor] = useState<FloorId>('studio');
  const [pick, setPick] = useState<string | undefined>(ME);
  const [said, say] = useSay();
  const esme = personOf('esme-quarrie')!;
  const [lead, ...others] = state.posts;
  return (
    <>
      <StatusRegion items={said} describe={sayIt} />
      <div className="page-title is-home">
        <div>
          <Title as="h1" className="hd is-hello" mb="0">
            Good morning, {firstName(me)}
          </Title>
          <Paragraph className="is-quiet lead">
            Tuesday, June 8. {IN_TODAY} of {EVERYONE} of us are in today.
          </Paragraph>
        </div>
        <Buttons mb="0">
          <Button as={Link} to="/people">
            <Icon name="user-group" />
            <Span>Find someone</Span>
          </Button>
          <Button as={Link} to="/spaces?what=desk" color="primary">
            <Icon name="location-dot" />
            <Span>Book a desk</Span>
          </Button>
        </Buttons>
      </div>

      <div className="with-side">
        <FloorCard
          floor={floor}
          onFloor={next => {
            setFloor(next);
            setPick(next === 'studio' ? ME : undefined);
          }}
          pick={pick}
          onPick={setPick}
          strip={<FloorStrip floor={floor} pick={pick} />}
        >
          <Paragraph className="is-quiet is-small floor-time">
            As it is at <b>{NOW_WORDS}</b>
          </Paragraph>
        </FloorCard>
        <div className="pile is-loose">
          <ToDo />
          <Card>
            <Heading more={{ to: '/time-off', text: 'Calendar' }}>
              Today
            </Heading>
            <ul className="day-list">
              {DAY.map(({ at, what, where, word }) => (
                <li key={what}>
                  <span className="hd">{at}</span>
                  <div>
                    <b>{what}</b>
                    <p className="is-quiet is-small">
                      <Icon name="location-dot" size="small" />
                      {[where, word].filter(Boolean).join('. ')}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <Heading more={{ to: '/time-off?whose=team', text: 'All away' }}>
              Away today
            </Heading>
            <ul className="pile is-tight">
              {PEOPLE.filter(({ away }) => away).map(person => (
                <li key={person.id} className="who">
                  <Face person={person} />
                  <div>
                    <Link to={`/people?person=${person.id}`}>
                      {person.name}
                    </Link>
                    <p className="is-quiet is-small">{person.away}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <nav aria-label="Quick links" className="quick">
        {QUICK.map(([icon, text, to], index) => (
          <Link
            key={text}
            to={to}
            className={`quick-tile ${glazeClass(index)}`}
          >
            <svg viewBox="0 0 40 40" aria-hidden="true">
              <circle cx="20" cy="20" r="17" />
              <circle cx="20" cy="20" r="11" />
            </svg>
            <Sign name={icon} size="medium" />
            <span>{text}</span>
          </Link>
        ))}
      </nav>

      <div className="with-side home-news">
        <section aria-labelledby="home-news">
          <div className="heading">
            <Title as="h2" id="home-news" className="hd is-card" mb="0">
              News
            </Title>
            <Link to="/news" className="more">
              All news
            </Link>
          </div>
          <div className="news-front">
            {lead && <Lead post={lead} />}
            <div className="pile is-loose">
              {others.slice(0, 2).map(post => (
                <Side key={post.id} post={post} />
              ))}
            </div>
          </div>
        </section>
        <Card>
          <Heading>New here</Heading>
          <ul className="pile is-loose">
            {NEW_HERE.map(({ who, text, since }) => {
              const person = personOf(who)!;
              return (
                <li key={who} className="who is-big">
                  <Face person={person} size={56} />
                  <div>
                    <Link to={`/people?person=${who}`}>{person.name}</Link>
                    <p>{text}</p>
                    <p className="is-quiet is-small">{since}</p>
                  </div>
                </li>
              );
            })}
          </ul>
          <Button
            isFullwidth
            mt="5"
            aria-disabled={state.hellos.includes(esme.id)}
            onClick={() => {
              if (state.hellos.includes(esme.id)) return;
              sayHello(esme.id);
              say('You said hello to Esme');
            }}
          >
            <Icon name={state.hellos.includes(esme.id) ? 'check' : 'mug-hot'} />
            <Span>
              {state.hellos.includes(esme.id)
                ? 'You said hello to Esme'
                : 'Say hello to Esme'}
            </Span>
          </Button>
        </Card>
      </div>
    </>
  );
}

const TO_DO = [
  {
    id: 'kiln',
    icon: 'shield-halved',
    what: 'Read the new kiln safety page',
    about: 'Due today. About four minutes',
    button: 'Read it',
    to: '/handbook?page=kiln-safety',
  },
  {
    id: 'priya',
    icon: 'calendar-days',
    what: 'Say yes or no to Priya’s time off',
    about: 'July 21 to 30',
    button: 'Answer',
    to: '/time-off?whose=team',
  },
  {
    id: 'slip',
    icon: 'receipt',
    what: 'Your May pay slip is ready',
    about: 'Paid May 31',
    button: 'Open',
    to: '/pay',
  },
];

function ToDo() {
  const { done } = useStore();
  const left = TO_DO.filter(({ id }) => !done.includes(id));
  return (
    <Card>
      <Heading>To do</Heading>
      {left.length === 0 ? (
        <p className="is-quiet">That’s everything. Go and get some bread.</p>
      ) : (
        <ul className="to-do">
          {left.map(({ id, icon, what, about, button, to }) => (
            <li key={id}>
              <Sign name={icon} />
              <div>
                <b>{what}</b>
                <p className="is-quiet is-small">{about}</p>
              </div>
              <Button
                as={Link}
                to={to}
                size="small"
                aria-label={`${button}: ${what}`}
              >
                {button}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
