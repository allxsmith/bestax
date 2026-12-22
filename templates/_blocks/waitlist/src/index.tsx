/**
 * The parts of a waitlist: `JoinForm` takes an email and says when it's
 * already in line, and `InviteCard` gives a link to share, with a step for
 * each friend who joins by it.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import './waitlist.css';
import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  Block,
  Box,
  Button,
  CopyButton,
  Field,
  Flex,
  Icon,
  Input,
  Paragraph,
  Span,
  Steps,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';

/** A whole address: something, an @, and a domain with a dot in it. */
export const isEmail = (text: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(text);

export type JoinAnswer = 'joined' | 'already';

/** An email and a button, with a line under them that says what comes of it. */
export function JoinForm({
  onJoin,
  button = 'Join the waitlist',
  placeholder = 'you@company.com',
  note,
  alreadyTitle = 'You’re already in line',
  alreadyText,
  isCentered,
}: {
  /** Adds the email. The button waits on it, and a throw says it wasn't added. */
  onJoin: (email: string) => Promise<JoinAnswer> | JoinAnswer;
  button?: ReactNode;
  placeholder?: string;
  /** Under the form, until there is something else to say. */
  note?: ReactNode;
  alreadyTitle?: ReactNode;
  /** What an address in line is told. */
  alreadyText?: (email: string) => ReactNode;
  /** Sets the line under the form in the middle. */
  isCentered?: boolean;
}) {
  const id = useId();
  const [email, setEmail] = useState('');
  const [problem, setProblem] = useState('');
  const [tries, setTries] = useState(0);
  const [already, setAlready] = useState('');
  const [isSending, setIsSending] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const refuse = (words: string) => {
    setTries(tries + 1);
    setProblem(words);
    inputRef.current?.focus();
  };

  const join = async (event: FormEvent) => {
    event.preventDefault();
    if (isSending) return;
    const address = email.trim();
    setAlready('');
    if (!isEmail(address)) {
      refuse('That isn’t a whole email address. Try one like ana@example.com.');
      return;
    }
    setProblem('');
    setIsSending(true);
    try {
      if ((await onJoin(address)) === 'already') setAlready(address);
    } catch {
      refuse('That didn’t go through. Try again in a minute.');
    }
    setIsSending(false);
  };

  const justify = isCentered ? 'center' : undefined;
  return (
    <form onSubmit={event => void join(event)} noValidate>
      <div className="waitlist-join">
        <Input
          ref={inputRef}
          type="email"
          autoComplete="email"
          aria-label="Your email"
          placeholder={placeholder}
          iconLeftName="envelope"
          size="medium"
          value={email}
          color={problem ? 'danger' : undefined}
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? `${id}-problem` : undefined}
          onChange={event => {
            setEmail(event.target.value);
            setProblem('');
            setAlready('');
          }}
        />
        <Button
          type="submit"
          color="primary"
          size="medium"
          isLoading={isSending}
        >
          <span>{button}</span>
          <Icon name="arrow-right" size="small" />
        </Button>
      </div>
      {/* New each time, so the same words are read again. */}
      {problem && (
        <Flex
          key={tries}
          id={`${id}-problem`}
          role="alert"
          justifyContent={justify}
          gap="1"
          mt="2"
          textSize="7"
          textColor="danger"
          colorShade="on-scheme"
        >
          <Icon name="circle-exclamation" size="small" />
          <span>{problem}</span>
        </Flex>
      )}
      {/* In the page before there's anything in it, so it's read out. */}
      <div role="status">
        {already && (
          <Box
            shadow="shadowless"
            bgColor="info"
            backgroundColorShade="soft"
            textAlign="left"
            p="4"
            mt="3"
            mb="0"
          >
            <Flex gap="2">
              <Icon
                name="circle-info"
                textColor="info"
                colorShade="on-scheme"
              />
              <div className="waitlist-note">
                <Strong display="block">{alreadyTitle}</Strong>
                {alreadyText?.(already)}
              </div>
            </Flex>
          </Box>
        )}
      </div>
      {note && !problem && !already && (
        <Flex
          justifyContent={justify}
          gap="1"
          mt="2"
          textSize="7"
          textColor="grey"
        >
          <Icon name="lock" size="small" />
          <span>{note}</span>
        </Flex>
      )}
    </form>
  );
}

/** A link to share, in a field that selects itself, beside a copy button. */
export function InviteLink({
  value,
  label = 'Your invite link',
}: {
  value: string;
  label?: string;
}) {
  const id = useId();
  return (
    <Field label={label} labelProps={{ htmlFor: id }} mb="0">
      <Field hasAddons mb="0">
        <Field.Control isExpanded>
          <Input
            id={id}
            readOnly
            value={value}
            fontFamily="monospace"
            onFocus={event => event.currentTarget.select()}
          />
        </Field.Control>
        <Field.Control>
          <CopyButton value={value} color="primary" />
        </Field.Control>
      </Field>
    </Field>
  );
}

export interface InviteStep {
  /** How many friends, "2 friends". */
  label: string;
  /** What they earn, "up 120 places". */
  text: string;
}

/** The invite link, and what each friend who joins by it earns. */
export function InviteCard({
  link,
  title = 'Move up the line',
  titleAs = 'h2',
  text,
  steps,
  friends = 0,
  children,
}: {
  link: string;
  title?: ReactNode;
  titleAs?: 'h2' | 'h3';
  text?: ReactNode;
  steps: InviteStep[];
  /** How many friends have joined so far. */
  friends?: number;
  /** Under the steps: other ways to share, say. */
  children?: ReactNode;
}) {
  return (
    <Box p="5">
      <Title as={titleAs} textSize="5" textWeight="semibold" mb="2">
        <Icon name="forward-fast" textColor="primary" colorShade="on-scheme" />{' '}
        {title}
      </Title>
      {text && <Paragraph>{text}</Paragraph>}
      <Block mt="5" mb="5">
        <InviteLink value={link} />
      </Block>
      <Steps
        aria-label={`${friends} of ${steps.length} friends have joined`}
        color="primary"
        value={friends}
        showStepNumbers
        mobileMode="compact"
        items={steps.map(({ label, text }) => ({
          label: (
            <>
              <Strong display="block">{label}</Strong>
              <Span textWeight="normal">{text}</Span>
            </>
          ),
        }))}
      />
      {children}
    </Box>
  );
}
