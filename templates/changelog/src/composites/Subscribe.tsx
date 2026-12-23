import {
  createContext,
  useContext,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
  Button,
  Buttons,
  Checkbox,
  Checkboxes,
  EmptyState,
  Icon,
  Input,
  Modal,
  RadioCard,
  Radios,
} from '@allxsmith/bestax-bulma';
import { KINDS, type Kind } from '../content';
import { useSay } from './useSay';

const SubscribeContext = createContext<((email?: string) => void) | null>(null);

/** Opens the form for updates by email, with an address already in it. */
export function useSubscribe() {
  const open = useContext(SubscribeContext);
  if (!open) throw new Error('useSubscribe needs a SubscribeProvider.');
  return open;
}

function Form({ start, onClose }: { start: string; onClose: () => void }) {
  const [email, setEmail] = useState(start);
  const [kinds, setKinds] = useState<string[]>(['new', 'improved', 'api']);
  const [often, setOften] = useState('month');
  const [problems, setProblems] = useState<{ email?: string; kinds?: string }>(
    {}
  );
  const [done, setDone] = useState(false);
  const [say, said] = useSay();

  // Nothing is sent. Hand these to your own mailing list here.
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = {
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        ? undefined
        : 'Enter an email address, like name@example.com.',
      kinds: kinds.length ? undefined : 'Pick at least one kind of update.',
    };
    setProblems(found);
    // The first thing to fix takes the keyboard, and is read out with why.
    const first = found.email ? 'email' : found.kinds ? 'kinds' : null;
    if (first) {
      event.currentTarget
        .querySelector<HTMLElement>(`[name="${first}"]`)
        ?.focus();
      say([found.email, found.kinds].filter(Boolean).join(' '));
    }
    setDone(!found.email && !found.kinds);
  };

  if (done) {
    return (
      <Modal.Card>
        <Modal.Card.Head>
          <Modal.Card.Title id="subscribe-title">
            Get updates by email
          </Modal.Card.Title>
          <Modal.Close />
        </Modal.Card.Head>
        <Modal.Card.Body role="status">
          <EmptyState
            icon={
              <Icon
                name="circle-check"
                textColor="success"
                colorShade="on-scheme"
              />
            }
            title="You’re subscribed"
            titleAs="h3"
            description={`${
              often === 'month' ? 'The next monthly digest' : 'The next release'
            } goes to ${email.trim()}. Every email has a link to change this.`}
          />
        </Modal.Card.Body>
        <Modal.Card.Foot>
          <Button color="primary" autoFocus onClick={onClose}>
            Done
          </Button>
        </Modal.Card.Foot>
      </Modal.Card>
    );
  }

  return (
    <Modal.Card>
      <Modal.Card.Head>
        <Modal.Card.Title id="subscribe-title">
          Get updates by email
        </Modal.Card.Title>
        <Modal.Close />
      </Modal.Card.Head>
      <Modal.Card.Body>
        <form id="subscribe" noValidate onSubmit={submit}>
          {said}
          <Input
            label="Email"
            type="email"
            name="email"
            autoComplete="email"
            iconLeftName="envelope"
            value={email}
            onChange={event => setEmail(event.target.value)}
            color={problems.email ? 'danger' : undefined}
            message={problems.email}
            messageColor="danger"
            aria-invalid={problems.email ? true : undefined}
          />
          <Checkboxes
            label="What to send"
            name="kinds"
            value={kinds}
            onChange={setKinds}
            message={problems.kinds}
            messageColor="danger"
          >
            {(Object.keys(KINDS) as Kind[]).map(kind => (
              <Checkbox key={kind} value={kind}>
                {KINDS[kind].label}
              </Checkbox>
            ))}
          </Checkboxes>
          <Radios
            label="How often"
            name="often"
            value={often}
            onChange={setOften}
          >
            <RadioCard
              value="release"
              title="Each release"
              description="Usually once a week"
              color="primary"
            />
            <RadioCard
              value="month"
              title="A monthly digest"
              description="On the first of each month"
              color="primary"
            />
          </Radios>
        </form>
      </Modal.Card.Body>
      <Modal.Card.Foot>
        <Buttons>
          <Button type="submit" form="subscribe" color="primary">
            <Icon name="envelope" />
            <span>Subscribe</span>
          </Button>
          <Button onClick={onClose}>Cancel</Button>
        </Buttons>
      </Modal.Card.Foot>
    </Modal.Card>
  );
}

/** Holds the form for updates by email, which any page can open. */
export function SubscribeProvider({ children }: { children: ReactNode }) {
  const [start, setStart] = useState<string | null>(null);
  const open = useMemo(
    () =>
      (email = '') =>
        setStart(email),
    []
  );
  const close = () => setStart(null);
  return (
    <SubscribeContext.Provider value={open}>
      {children}
      <Modal
        isActive={start !== null}
        onClose={close}
        aria-labelledby="subscribe-title"
      >
        <Modal.Background onClick={close} />
        {start !== null && <Form start={start} onClose={close} />}
      </Modal>
    </SubscribeContext.Provider>
  );
}
