import { useState } from 'react';
import { Link } from 'react-router';
import { z } from 'zod';
import {
  Avatar,
  Button,
  Dialog,
  Icon,
  IconButton,
  Input,
  LinkButton,
  Modal,
  Select,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { Board } from '../composites/Board';
import { dayWords } from '../composites/dates';
import { Key } from '../composites/Key';
import { Panel } from '../composites/Panel';
import { Pill } from '../composites/Pill';
import { Tile } from '../composites/Tile';
import { useTitle } from '../composites/useTitle';
import { useVault } from '../composites/useVault';
import { firstName, inWords, plural } from '../composites/words';
import type { Access, Person, Share } from '../vault';

const WAITS = [1, 3, 7, 14, 30];
/** The spare key is cut for one person, so it's always the same one. */
const SPARE = { cut: 'spare-key', cuts: 9 };

const invitation = z.object({
  name: z.string().trim().min(1, 'Who is it for?'),
  // Trimmed first, since a phone can fill one in with a space after it.
  email: z
    .string()
    .trim()
    .pipe(z.email('Enter an email, like hazel@miller.example')),
  access: z.enum(['use', 'change']),
});

function AccessOptions() {
  return (
    <>
      <option value="use">Can use</option>
      <option value="change">Can change</option>
    </>
  );
}

function InviteForm({ onClose }: { onClose: () => void }) {
  const { act, store, people } = useVault();
  const form = useForm({
    schema: invitation.refine(
      ({ email }) => !people.some(each => each.email === email.toLowerCase()),
      { path: ['email'], message: 'They’re in the household already' }
    ),
    defaultValues: { name: '', email: '', access: 'use' },
  });
  return (
    <Form
      form={form}
      onSubmit={async ({ name, email, access }) => {
        const isDone = await act(
          () =>
            store.people.invite({ name, email: email.toLowerCase(), access }),
          `${firstName(name)} is invited. This is a demo, so no email goes out.`
        );
        if (isDone) onClose();
      }}
    >
      <Input bind={form.field('name')} label="Name" autoComplete="off" />
      <Input
        bind={form.field('email')}
        type="email"
        label="Email"
        placeholder="hazel@miller.example"
        autoComplete="off"
      />
      <Select
        bind={form.field('access')}
        label="In the household’s folder"
        isFullwidth
      >
        <AccessOptions />
      </Select>
      <div className="form-actions">
        <FormSubmit color="primary">Invite</FormSubmit>
        <Button type="button" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </Form>
  );
}

function Household() {
  const { act, store, people, items } = useVault();
  const [leaving, setLeaving] = useState<Person>();
  const count = items.filter(item => item.isHousehold).length;
  return (
    <Panel
      title="Household"
      text={`A shared folder, ${count} ${plural(count, 'thing')} in it`}
      action={
        <Button as={Link} to="/?folder=Household">
          Open<span className="is-sr-only"> the household’s folder</span>
        </Button>
      }
    >
      <ul>
        {people.map(person => (
          <li key={person.id} className="person">
            <Avatar name={person.name} size={38} aria-hidden />
            <div className="person-words">
              <strong>{person.name}</strong>
              <span className="is-quiet">
                {person.access === 'owner'
                  ? 'You'
                  : person.isInvited
                    ? `${person.email}, invited`
                    : person.email}
              </span>
            </div>
            {person.access === 'owner' ? (
              <span className="is-quiet">Owner</span>
            ) : (
              <div className="person-actions">
                <Select
                  aria-label={`What ${person.name} can do`}
                  value={person.access}
                  onChange={event => {
                    const access = event.target.value as Access;
                    void act(
                      () => store.people.setAccess(person.id, access),
                      `${firstName(person.name)} can ${access === 'use' ? 'use what’s in it, and not change it' : 'change what’s in it'} now.`
                    );
                  }}
                >
                  <AccessOptions />
                </Select>
                <IconButton
                  icon="xmark"
                  color="ghost"
                  aria-label={`Take ${person.name} out of the household`}
                  onClick={() => setLeaving(person)}
                />
              </div>
            )}
          </li>
        ))}
      </ul>
      <p className="panel-note">
        <strong>Can use</strong> fills it in and copies it.{' '}
        <strong>Can change</strong> also edits it and adds to the folder. Either
        one can read it if they try, so share only with people you trust.
      </p>
      <Dialog
        isOpen={Boolean(leaving)}
        portal
        title={`Take ${leaving ? firstName(leaving.name) : ''} out?`}
        message="They lose the shared folder and anything you shared with them alone. They may have copied a password, so change the ones that matter."
        confirmText="Take them out"
        type="danger"
        focusCancel
        onCancel={() => setLeaving(undefined)}
        onConfirm={() => {
          if (leaving)
            void act(
              () => store.people.remove(leaving.id),
              `${firstName(leaving.name)} is out of the household.`
            );
          setLeaving(undefined);
        }}
      />
    </Panel>
  );
}

function OneAtATime() {
  const { act, store, people, shares, items } = useVault();
  const wordsOf = ({ to, access, since, ends }: Share) => {
    if ('link' in to) return `A link for a guest, opened once. Ends ${ends}`;
    const person = people.find(each => each.id === to.personId);
    return `${person ? firstName(person.name) : 'Someone'} can ${access} it. Since ${dayWords(since)}`;
  };
  return (
    <Panel
      title="Shared one at a time"
      text={
        shares.length === 0 ? 'Nothing is. Open something to share it.' : ''
      }
    >
      {shares.length > 0 && (
        <ul>
          {shares.map(share => {
            const item = items.find(each => each.id === share.itemId);
            if (!item) return null;
            return (
              <li key={share.id} className="person">
                <Tile item={item} size={38} />
                <div className="person-words">
                  <strong>{item.name}</strong>
                  <span className="is-quiet">{wordsOf(share)}</span>
                </div>
                <Button
                  onClick={() =>
                    void act(
                      () => store.shares.stop(share.id),
                      `${item.name} isn’t shared that way any more.`
                    )
                  }
                >
                  Stop
                  <span className="is-sr-only"> sharing {item.name}</span>
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

function SpareKey() {
  const { act, store, emergency } = useVault();
  const { person, days, asked, letIn } = emergency;
  const name = firstName(person.name);
  const wait = `${inWords(days)} ${plural(days, 'day')}`;
  const steps = [
    [
      `${name} asks`,
      'From an account of their own, with one button and no password of yours.',
    ],
    [
      'You hear the same minute',
      'By email, and on each device you’re signed in on.',
    ],
    [
      `${wait.charAt(0).toUpperCase()}${wait.slice(1)} ${plural(days, 'passes', 'pass')}`,
      'Say no at any time and nothing opens.',
    ],
    ['They can read, not change', 'And you can take it back later.'],
  ];
  const answer = (say: 'no' | 'yes', done: string) => () =>
    void act(() => store.emergency.answer(say), done);
  return (
    <section className="spare">
      <Board className="spare-head">
        <Title as="h2" textSize="4">
          If something happens to you
        </Title>
        <p className="is-quiet">
          {name} can ask for the spare key. You have {wait} to say no.
        </p>
        <div className="spare-key">
          <Key shape={SPARE} metal="steel" length="11.875rem" isFlat />
          <Pill className="is-cream-pill">
            {letIn
              ? `Lent to ${name}`
              : asked
                ? `${name} has asked`
                : 'Spare, on its hook'}
          </Pill>
        </div>
      </Board>
      {(asked || letIn) && (
        <div className="spare-asked">
          <p>
            <strong>
              {letIn
                ? `${name} can read your vault, since ${dayWords(letIn)}.`
                : `${name} asked on ${dayWords(asked!)}.`}
            </strong>{' '}
            {!letIn && `It opens in ${wait} unless you say no.`}
          </p>
          <div className="form-actions">
            <Button
              color="primary"
              onClick={answer(
                'no',
                letIn
                  ? 'You have the spare key back.'
                  : `You said no. ${name} can ask again.`
              )}
            >
              {letIn ? 'Take it back' : 'Say no'}
            </Button>
            {!letIn && (
              <Button
                onClick={answer(
                  'yes',
                  `${name} can read your vault now, and can’t change it.`
                )}
              >
                Let {name} in now
              </Button>
            )}
          </div>
        </div>
      )}
      <ol className="spare-steps">
        {steps.map(([title, text], at) => (
          <li key={at}>
            <span className="step-at" aria-hidden="true">
              {at + 1}
            </span>
            <div>
              <strong>{title}</strong>
              <p className="is-quiet">{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="person">
        <Avatar name={person.name} size={38} aria-hidden />
        <div className="person-words">
          <strong>{person.name}</strong>
          <span className="is-quiet">{person.email}</span>
        </div>
        <div className="person-actions">
          <Select
            aria-label="How long you have to say no"
            value={days}
            onChange={event => {
              const next = Number(event.target.value);
              void act(
                () => store.emergency.setDays(next),
                `You have ${inWords(next)} ${plural(next, 'day')} to say no now.`
              );
            }}
          >
            {WAITS.map(each => (
              <option key={each} value={each}>
                {each} {plural(each, 'day')}
              </option>
            ))}
          </Select>
        </div>
      </div>
      {store.demo && !asked && !letIn && (
        <p className="panel-note">
          <LinkButton
            variant="underline"
            className="in-text"
            onClick={() =>
              void act(
                () => store.demo!.askForSpareKey(),
                `${name} has asked for the spare key.`
              )
            }
          >
            See what happens when {name} asks
          </LinkButton>
        </p>
      )}
    </section>
  );
}

export function People() {
  useTitle('People');
  const [isInviting, setInviting] = useState(false);
  return (
    <>
      <div className="page-head">
        <Title as="h1" textSize="3" mb="0">
          Who else can get in
        </Title>
        <Button color="primary" onClick={() => setInviting(true)}>
          <Icon name="user-plus" size="small" />
          <Span>Invite</Span>
        </Button>
      </div>
      <div className="two-columns is-wide-last">
        <div>
          <Household />
          <OneAtATime />
        </div>
        <SpareKey />
      </div>
      <Modal
        active={isInviting}
        onClose={() => setInviting(false)}
        modalCardTitle="Invite someone to the household"
        type="card"
        portal
      >
        {isInviting && <InviteForm onClose={() => setInviting(false)} />}
      </Modal>
    </>
  );
}
