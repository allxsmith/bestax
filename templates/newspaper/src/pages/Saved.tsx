import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import {
  Button,
  EmptyState,
  Icon,
  IconButton,
  Paragraph,
  Select,
  Switch,
  Title,
} from '@allxsmith/bestax-bulma';
import { focusIfLost } from '../blocks/lost-focus';
import { useSaved } from '../blocks/saved-items';
import { alerts, savedStories, useTitle } from '../composites/hooks';
import { RuledHead, StoryRow } from '../composites/Story';
import { SECTIONS, WRITERS, clock, sectionOf } from '../data/paper';
import { BRIDGE, LAST_READ, storiesOf } from '../data/stories';

interface Alert {
  id: string;
  name: string;
  often: string;
}

const ALERTS: Alert[] = [
  { id: 'breaking', name: 'Breaking news', often: 'A few times a week' },
  {
    id: 'live',
    name: 'Live stories I open',
    often: 'Only their key moments',
  },
  ...SECTIONS.map(section => ({
    id: section.id,
    name: `Every story in ${section.name}`,
    often: section.id === 'harbor' ? 'About three a day' : 'About one a day',
  })),
  ...WRITERS.map(writer => ({
    id: writer.id,
    name: `New from ${writer.name}`,
    often: 'About four a week',
  })),
];
/** The ones listed before the reader has turned anything on. */
const ALWAYS = ['breaking', 'live', 'harbor', 'nerys-ablewhite'];

const HOURS = ['20:00', '21:00', '22:00', '23:00'];
const MORNINGS = ['06:00', '07:00', '08:00', '09:00'];

/** `22:00` as `10 pm`. */
const onTheHour = (time: string) => clock(time).replace(':00', '');

function QuietHours() {
  const [isOpen, setIsOpen] = useState(false);
  const [from, setFrom] = useState('22:00');
  const [to, setTo] = useState('07:00');
  return (
    <div className="quiet-hours">
      <div className="alert-row">
        <div>
          <strong>Quiet hours</strong>
          <Paragraph className="is-quiet is-small" role="status">
            {onTheHour(from)} to {onTheHour(to)}
          </Paragraph>
        </div>
        <Button
          aria-expanded={isOpen}
          aria-label={isOpen ? 'Done with quiet hours' : 'Change quiet hours'}
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? 'Done' : 'Change'}
        </Button>
      </div>
      {isOpen && (
        <div className="quiet-fields">
          <Select
            label="From"
            value={from}
            onChange={event => setFrom(event.target.value)}
          >
            {HOURS.map(hour => (
              <option key={hour} value={hour}>
                {onTheHour(hour)}
              </option>
            ))}
          </Select>
          <Select
            label="Until"
            value={to}
            onChange={event => setTo(event.target.value)}
          >
            {MORNINGS.map(hour => (
              <option key={hour} value={hour}>
                {onTheHour(hour)}
              </option>
            ))}
          </Select>
        </div>
      )}
    </div>
  );
}

function AlertList() {
  const on = useSaved(alerts);
  // One turned off here stays listed until the page is left, to turn on again.
  const [listed] = useState(() => new Set([...ALWAYS, ...on.ids]));
  return (
    <section aria-labelledby="alerts">
      <div className="ruled-head">
        <Title as="h2" className="hd is-28" id="alerts" mb="0">
          Ring me for
        </Title>
      </div>
      <ul className="alert-list">
        {ALERTS.filter(({ id }) => listed.has(id) || on.has(id)).map(
          ({ id, name, often }) => (
            <li key={id} className="alert-row">
              <div>
                <strong id={`alert-${id}`}>{name}</strong>
                <Paragraph className="is-quiet is-small">{often}</Paragraph>
              </div>
              <Switch
                isRounded
                color="primary"
                aria-labelledby={`alert-${id}`}
                checked={on.has(id)}
                onChange={() => on.toggle(id)}
              />
            </li>
          )
        )}
      </ul>
      <QuietHours />
    </section>
  );
}

/** The stories the reader kept, and what the paper tells them about. */
export function Saved() {
  useTitle('Saved and alerts');
  const saved = useSaved(savedStories);
  const stories = storiesOf([...saved.ids].reverse());
  const nextRef = useRef<string | null>(null);

  // A story taken off takes its button with it, so the keyboard goes to the
  // next one's, or to the heading once there are none.
  useEffect(() => {
    if (nextRef.current === null) return;
    focusIfLost(
      document.getElementById(nextRef.current) ??
        document.getElementById('saved-title')
    );
    nextRef.current = null;
  }, [saved.ids]);

  return (
    <div className="page-width page-body">
      <Title
        as="h1"
        className="hd is-saved"
        id="saved-title"
        tabIndex={-1}
        mb="0"
      >
        Saved and alerts
      </Title>
      <div className="saved-columns">
        <section aria-label="Saved stories">
          <RuledHead>Saved stories</RuledHead>
          {stories.length ? (
            <div className="story-list">
              {stories.map((story, index) => (
                <StoryRow
                  key={story.slug}
                  story={story}
                  kicker={sectionOf(story.section).name}
                  action={
                    <IconButton
                      id={`remove-${story.slug}`}
                      className="bare-button"
                      icon={<Icon name="bookmark" />}
                      aria-label={`Take off ${story.title}`}
                      onClick={() => {
                        const next = stories[index + 1] ?? stories[index - 1];
                        nextRef.current = next ? `remove-${next.slug}` : '';
                        saved.toggle(story.slug);
                      }}
                    />
                  }
                >
                  {story.slug === BRIDGE && (
                    <Paragraph className="is-strong is-small" mt="2">
                      <mark className="is-new">
                        Changed since you read it at {clock(LAST_READ.time)}
                      </mark>
                    </Paragraph>
                  )}
                </StoryRow>
              ))}
            </div>
          ) : (
            <EmptyState
              titleAs="h3"
              title="Nothing saved yet"
              description="Press Save on a story and it waits for you here."
              py="5"
            >
              <Button as={Link} to="/">
                Back to the front page
              </Button>
            </EmptyState>
          )}
        </section>
        <AlertList />
      </div>
    </div>
  );
}
