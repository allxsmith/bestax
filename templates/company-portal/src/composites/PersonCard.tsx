import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import {
  Button,
  Buttons,
  DescriptionList,
  Icon,
  Paragraph,
  Span,
  Switch,
  TextArea,
  Title,
} from '@allxsmith/bestax-bulma';
import { ME, emailOf, firstName, personOf, type Person } from '../data/people';
import { showDesk, useStore } from '../data/store';
import { spotOf, whereWords } from '../data/where';
import { Face } from './Face';
import { Floor } from './Floor';
import { flagFor } from './FloorCard';
import { Card } from './Parts';

/** One person: what to ask them about, and where they are right now. */
export function PersonCard({ person }: { person: Person }) {
  const state = useStore();
  const isMe = person.id === ME;
  const boss = personOf(person.boss);
  const spot = spotOf(person, state);
  const { words } = whereWords(person, state);
  return (
    <Card className="person-card" aria-label={person.name}>
      <div className="person-top">
        <Face person={person} size={96} />
        <div>
          <Title as="h2" className="hd is-name" mb="0">
            {person.name}
          </Title>
          <Paragraph className="is-quiet">
            {person.job}, {person.team}
          </Paragraph>
        </div>
      </div>
      {isMe ? (
        <div className="person-mine">
          <Switch
            checked={state.showsDesk}
            onChange={event => showDesk(event.target.checked)}
            color="primary"
          >
            Show my desk
          </Switch>
          <Paragraph className="is-quiet is-small">
            Off hides it everywhere, search too
          </Paragraph>
        </div>
      ) : (
        <Contact person={person} />
      )}
      <DescriptionList orientation="horizontal" className="facts">
        <DescriptionList.Item label="Ask about" value={person.askAbout} />
        {boss && (
          <DescriptionList.Item
            label="Works with"
            value={
              <Link to={`/people?person=${boss.id}`} className="more">
                {boss.name}
              </Link>
            }
          />
        )}
        <DescriptionList.Item label="Hours" value={person.hours} />
        <DescriptionList.Item label="Here since" value={person.since} />
        <DescriptionList.Item label="Today" value={words} />
      </DescriptionList>
      {spot && (
        <Link
          to={`/spaces?floor=${spot.floor.id}&pick=${person.id}`}
          className="person-floor"
          aria-label={`See ${firstName(person)} on the ${spot.floor.name} floor`}
        >
          <Floor
            floor={spot.floor}
            pick={person.id}
            flag={flagFor(person.id, state)}
            isCropped
          />
        </Link>
      )}
    </Card>
  );
}

/** Message and email. A message is written here, where you already are. */
function Contact({ person }: { person: Person }) {
  const first = firstName(person);
  const [is, setIs] = useState<'shut' | 'open' | 'sent'>('shut');
  const [text, setText] = useState('');
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const sentRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (is === 'open') boxRef.current?.focus();
    if (is === 'sent') sentRef.current?.focus();
  }, [is]);
  const send = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return boxRef.current?.focus();
    setText('');
    setIs('sent');
  };
  return (
    <>
      <Buttons className="person-buttons">
        <Button
          color="primary"
          aria-expanded={is === 'open'}
          onClick={() => setIs(is === 'open' ? 'shut' : 'open')}
        >
          <Icon name="comment" variant="regular" />
          <Span>Message</Span>
        </Button>
        <Button as="a" href={`mailto:${emailOf(person)}`}>
          <Icon name="envelope" variant="regular" />
          <Span>Email</Span>
        </Button>
      </Buttons>
      {is === 'open' && (
        <form onSubmit={send} className="pile">
          <TextArea
            ref={boxRef}
            label={`Say something to ${first}`}
            rows={3}
            value={text}
            onChange={event => setText(event.target.value)}
          />
          <div>
            <Button type="submit">Send it</Button>
          </div>
        </form>
      )}
      {is === 'sent' && (
        <p ref={sentRef} tabIndex={-1} className="note is-good">
          Sent to {first}. This is a demo, so it didn’t leave your browser.
        </p>
      )}
    </>
  );
}
