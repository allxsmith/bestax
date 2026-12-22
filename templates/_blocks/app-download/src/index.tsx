/**
 * The ways to get an app. `StoreButtons` has a button for each store,
 * `QrCard` a code to point a phone at from a computer, and `SendLink` a form
 * that emails the link. The stores are named in words and never by their
 * logos: each store owns its badge and says who may use it and how.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import './app-download.css';
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
  Box,
  Button,
  Buttons,
  Field,
  Flex,
  Icon,
  Input,
  Paragraph,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import encodeQR from 'qr';

export interface Store {
  /** The store's name, "App Store". */
  name: string;
  /** Whose phones it's for, "iPhone". */
  phone: string;
  /** The app's page in it. Left out, the button calls `onPick` alone. */
  href?: string;
}

/** A dark button for each store, with the phone it's for over its name. */
export function StoreButtons({
  stores,
  size,
  onPick,
}: {
  stores: Store[];
  size?: 'small';
  /** Called with the store a visitor picks, to count it, say. */
  onPick?: (store: Store) => void;
}) {
  return (
    <Buttons mb="0">
      {stores.map(store => (
        <Button
          key={store.name}
          {...(store.href ? { as: 'a' as const, href: store.href } : {})}
          color="dark"
          mb="0"
          className={
            size === 'small'
              ? 'app-download-store is-compact'
              : 'app-download-store'
          }
          onClick={() => onPick?.(store)}
        >
          <Span className="app-download-phone">For {store.phone}</Span>
          <Span textWeight="semibold">{store.name}</Span>
        </Button>
      ))}
    </Buttons>
  );
}

/**
 * A link as a QR code, one path of a unit square per dark module, with the
 * quiet zone scanners need. It stays black on white in both color schemes,
 * since a scanner reads dark on light. The words beside it say what it does.
 */
function QrCode({
  value,
  label,
  size,
}: {
  value: string;
  label: string;
  size: number;
}) {
  const { modules, path } = useMemo(() => {
    const matrix = encodeQR(value, 'raw', { border: 4 });
    return {
      modules: matrix.length,
      path: matrix
        .flatMap((row, y) =>
          row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ''))
        )
        .join(''),
    };
  }, [value]);
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${modules} ${modules}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className="app-download-code"
    >
      <rect width={modules} height={modules} fill="white" />
      <path d={path} fill="black" />
    </svg>
  );
}

/** A card with the code, for a visitor on a computer. Hide it on a phone. */
export function QrCard({
  value,
  label = 'A QR code for the download page',
  title,
  text,
  size = 112,
  isStacked,
}: {
  /** The whole address the code opens. */
  value: string;
  label?: string;
  title?: ReactNode;
  text: ReactNode;
  size?: number;
  /** Puts the words under the code rather than beside it. */
  isStacked?: boolean;
}) {
  return (
    <Box
      p="4"
      mb="0"
      display="inline-flex"
      flexDirection={isStacked ? 'column' : undefined}
      alignItems={isStacked ? 'flex-start' : 'center'}
      gap="2"
    >
      <QrCode value={value} label={label} size={size} />
      <div className="app-download-words">
        {title && <Strong display="block">{title}</Strong>}
        <Paragraph>{text}</Paragraph>
      </div>
    </Box>
  );
}

/** A whole address: something, an @, and a domain with a dot in it. */
const isEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(text);

/** A form that emails the link, for a visitor who isn't on their phone. */
export function SendLink({
  onSend,
  title = 'Send yourself a link',
  titleAs = 'h2',
  text,
  sentText = 'Open it on your phone. It can take a minute to arrive.',
}: {
  /** Sends the email. The button waits on it, and a throw says it didn't go. */
  onSend: (email: string) => Promise<void> | void;
  title?: ReactNode;
  titleAs?: 'h2' | 'h3';
  text?: ReactNode;
  sentText?: ReactNode;
}) {
  const id = useId();
  const [email, setEmail] = useState('');
  const [problem, setProblem] = useState('');
  const [tries, setTries] = useState(0);
  const [sentTo, setSentTo] = useState('');
  const [status, setStatus] = useState<'open' | 'sending' | 'sent'>('open');
  const inputRef = useRef<HTMLInputElement>(null);
  const sentRef = useRef<HTMLDivElement>(null);

  // The button that held focus is gone once the link is sent, so focus goes
  // to the words that took the form's place.
  useEffect(() => {
    if (status === 'sent') sentRef.current?.focus();
  }, [status]);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (status === 'sending') return;
    setTries(tries + 1);
    const address = email.trim();
    if (!isEmail(address)) {
      setProblem('Enter a whole email address, like june@example.com.');
      inputRef.current?.focus();
      return;
    }
    setEmail(address);
    setProblem('');
    setStatus('sending');
    try {
      await onSend(address);
      setSentTo(address);
      setStatus('sent');
    } catch {
      setStatus('open');
      setProblem('That didn’t go. Try again in a minute.');
      inputRef.current?.focus();
    }
  };

  return (
    <Box p="5" mb="0" fullHeight>
      <Title as={titleAs} textSize="6" textWeight="semibold" mb="1">
        {title}
      </Title>
      {text && <Paragraph>{text}</Paragraph>}
      {status === 'sent' ? (
        <div ref={sentRef} tabIndex={-1}>
          <Box
            shadow="shadowless"
            bgColor="success"
            backgroundColorShade="soft"
            p="4"
            mt="4"
            mb="0"
          >
            <Flex gap="2">
              <Icon
                name="circle-check"
                textColor="success"
                colorShade="on-scheme"
              />
              <div className="app-download-words">
                <Strong display="block">Link sent to {sentTo}</Strong>
                <Paragraph className="app-download-sent">{sentText}</Paragraph>
              </div>
            </Flex>
          </Box>
        </div>
      ) : (
        <form onSubmit={event => void send(event)} noValidate>
          <Field hasAddons mt="4" mb="0">
            <Field.Control isExpanded iconLeftName="envelope">
              <Input
                ref={inputRef}
                type="email"
                autoComplete="email"
                aria-label="Your email"
                placeholder="you@example.com"
                value={email}
                color={problem ? 'danger' : undefined}
                aria-invalid={problem ? true : undefined}
                aria-describedby={problem ? `${id}-problem` : undefined}
                onChange={event => {
                  setEmail(event.target.value);
                  setProblem('');
                }}
              />
            </Field.Control>
            <Field.Control>
              <Button
                type="submit"
                color="primary"
                isLoading={status === 'sending'}
              >
                Send link
              </Button>
            </Field.Control>
          </Field>
          {/* New each time, so the same words are read again. */}
          {problem && (
            <Paragraph
              key={tries}
              id={`${id}-problem`}
              role="alert"
              textSize="7"
              textColor="danger"
              colorShade="on-scheme"
              mt="2"
            >
              {problem}
            </Paragraph>
          )}
        </form>
      )}
    </Box>
  );
}
