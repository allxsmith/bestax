/**
 * The free trial's dialog, opened from any "Start free trial" button on the
 * site through `useTrial()`. It's a mock: it checks the email, shows that a
 * link went out, and sends nothing. Point `request` at your sign-up API.
 */
import {
  createContext,
  useCallback,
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
  EmptyState,
  Icon,
  Input,
  Modal,
  Paragraph,
} from '@allxsmith/bestax-bulma';

interface TrialState {
  /** Open the dialog, with an email already typed elsewhere. */
  openTrial: (email?: string) => void;
}

const TrialContext = createContext<TrialState>({ openTrial: () => {} });

export const useTrial = () => useContext(TrialContext);

function TrialDialog({
  email: start,
  onClose,
}: {
  email: string;
  onClose: () => void;
}) {
  const [email, setEmail] = useState(start);
  const [site, setSite] = useState('');
  const [weekly, setWeekly] = useState(true);
  const [problem, setProblem] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const request = (event: FormEvent) => {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setProblem('Enter your work email, such as you@company.example');
      return;
    }
    setSent(true);
  };

  if (sent) {
    return (
      <Modal
        active
        type="card"
        onClose={onClose}
        modalCardTitle={
          <span>
            <Icon
              name="envelope-circle-check"
              textColor="primary"
              colorShade="on-scheme"
            />{' '}
            Check your inbox
          </span>
        }
        modalCardFoot={
          <Buttons>
            <Button color="primary" onClick={onClose}>
              <Icon name="check" />
              <span>Done</span>
            </Button>
            <Button onClick={() => setSent(false)}>
              <Icon name="rotate-left" />
              <span>Use another email</span>
            </Button>
          </Buttons>
        }
      >
        <EmptyState
          icon={<Icon name="paper-plane" />}
          title="Your link is on its way"
          description={`We sent a sign-in link to ${email}. It works for the next 24 hours.`}
        />
      </Modal>
    );
  }

  return (
    <Modal
      active
      type="card"
      onClose={onClose}
      modalCardTitle={
        <span>
          <Icon name="rocket" textColor="primary" colorShade="on-scheme" />{' '}
          Start your free trial
        </span>
      }
      modalCardFoot={
        <Buttons>
          <Button color="primary" type="submit" form="trial-form">
            <Icon name="paper-plane" />
            <span>Send my link</span>
          </Button>
          <Button onClick={onClose}>Cancel</Button>
        </Buttons>
      }
    >
      <form id="trial-form" onSubmit={request} noValidate>
        <Paragraph mb="5">
          30 days of Growth, free. We send a link to finish setting up, and ask
          for a card only when you pick a plan.
        </Paragraph>
        <Input
          label="Work email"
          type="email"
          iconLeftName="envelope"
          autoComplete="email"
          required
          value={email}
          onChange={event => {
            setEmail(event.target.value);
            setProblem(null);
          }}
          message={problem}
          messageColor="danger"
          color={problem ? 'danger' : undefined}
          aria-invalid={problem ? true : undefined}
          autoFocus
        />
        <Input
          label="Your site"
          iconLeftName="globe"
          placeholder="yoursite.example"
          value={site}
          onChange={event => setSite(event.target.value)}
          message="You can add more sites once you're in."
        />
        <Checkbox
          checked={weekly}
          onChange={event => setWeekly(event.target.checked)}
        >
          {' '}
          Send me the Monday email
        </Checkbox>
      </form>
    </Modal>
  );
}

/** Wrap the site once; any button under it can open the dialog. */
export function TrialProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<string | null>(null);
  const openTrial = useCallback((email = '') => setOpen(email), []);
  const value = useMemo(() => ({ openTrial }), [openTrial]);
  return (
    <TrialContext.Provider value={value}>
      {children}
      {open !== null && (
        <TrialDialog email={open} onClose={() => setOpen(null)} />
      )}
    </TrialContext.Provider>
  );
}

/** The site's "Start free trial" button. */
export function TrialButton({
  size,
  color = 'primary',
  children = 'Start free trial',
}: {
  size?: 'medium';
  color?: 'primary' | 'white';
  children?: ReactNode;
}) {
  const { openTrial } = useTrial();
  return (
    <Button color={color} size={size} onClick={() => openTrial()}>
      <Icon name="rocket" />
      <span>{children}</span>
    </Button>
  );
}
