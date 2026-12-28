/**
 * A newsletter's sign-up: `NewsletterForm` takes an email, says in words when
 * the address won't do, and gives its place to a thank-you once it's sent. The
 * heading and the box or band round it are the page's own.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import {
  useId,
  useRef,
  useState,
  type ComponentProps,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
  Block,
  Button,
  Control,
  Field,
  Icon,
  Input,
  Paragraph,
  StatusRegion,
} from '@allxsmith/bestax-bulma';

/** A whole address: something, an @, and a domain with a dot in it. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Line = { id: string; text: string };
const textOf = (line: Line) => line.text;

/** Moves the keyboard to the thank-you as it takes the form's place. */
const focusOnArrival = (node: HTMLElement | null) => node?.focus();

export interface NewsletterFormProps {
  /**
   * Adds the address to your list. The button waits on it, and a throw says
   * the address wasn't added. Without it, nothing is sent.
   */
  onJoin?: (email: string) => Promise<void> | void;
  /** What takes the form's place, given the address that joined. */
  thanks: (email: string) => ReactNode;
  /** The button's words. */
  button?: ReactNode;
  /** A line above the field, gone once the address is sent. */
  text?: ReactNode;
  /** What a half address is told. */
  problem?: string;
  /**
   * `stacked` puts a full-width button under a field with a label on the page,
   * for a card. `row` joins the two, with the label for screen readers.
   */
  layout?: 'stacked' | 'row';
  /** The field's name: on the page when stacked, for screen readers in a row. */
  label?: string;
  /** Shown in an empty field, in a row. */
  placeholder?: string;
}

/** An email and a button, then a thank-you in their place. */
export function NewsletterForm({
  onJoin,
  thanks,
  button = 'Subscribe',
  text,
  problem = 'Add an address like you@example.com.',
  layout = 'stacked',
  label = layout === 'row' ? 'Your email address' : 'Email',
  placeholder = 'you@example.com',
}: NewsletterFormProps) {
  const id = useId();
  const fieldRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState('');
  const [wrong, setWrong] = useState('');
  const [said, setSaid] = useState<Line[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [joined, setJoined] = useState('');
  const isRow = layout === 'row';

  // Moving the focus isn't enough: a form sent with Enter has it in the field
  // already, so nothing would be read. A new id reads the same words again.
  const refuse = (words: string) => {
    setWrong(words);
    setSaid(([last]) => [
      { id: String(Number(last?.id ?? 0) + 1), text: words },
    ]);
    fieldRef.current?.focus();
  };

  const join = async (event: FormEvent) => {
    event.preventDefault();
    if (isSending) return;
    const address = email.trim();
    if (!EMAIL.test(address)) {
      refuse(problem);
      return;
    }
    setWrong('');
    setIsSending(true);
    try {
      await onJoin?.(address);
      setJoined(address);
    } catch {
      refuse('That didn’t go through. Try again in a minute.');
    }
    setIsSending(false);
  };

  const field = {
    ref: fieldRef,
    type: 'email',
    autoComplete: 'email',
    value: email,
    onChange: event => {
      setEmail(event.target.value);
      setWrong('');
    },
    'aria-invalid': wrong ? true : undefined,
  } satisfies ComponentProps<typeof Input>;

  return (
    <>
      {/* In the page before there's anything in it, so it's read out. */}
      <div role="status">
        {joined && (
          <div ref={focusOnArrival} tabIndex={-1}>
            {isRow ? (
              <Paragraph textColor="success" colorShade="on-scheme">
                <Icon name="circle-check" /> {thanks(joined)}
              </Paragraph>
            ) : (
              <Paragraph>
                <Icon name="circle-check" textColor="success" />{' '}
                {thanks(joined)}
              </Paragraph>
            )}
          </div>
        )}
      </div>
      {!joined && (
        <form noValidate onSubmit={event => void join(event)}>
          <StatusRegion items={said} describe={textOf} />
          {text && <Paragraph mb="4">{text}</Paragraph>}
          {isRow ? (
            <>
              <Field hasAddons mb="1">
                <Control isExpanded hasIconsLeft iconLeftName="envelope">
                  <Input
                    {...field}
                    aria-label={label}
                    aria-describedby={wrong ? `${id}-wrong` : undefined}
                    color={wrong ? 'danger' : undefined}
                    placeholder={placeholder}
                  />
                </Control>
                <Control>
                  <Button type="submit" isLoading={isSending}>
                    {button}
                  </Button>
                </Control>
              </Field>
              {wrong && (
                <Paragraph
                  id={`${id}-wrong`}
                  textSize="7"
                  textColor="danger"
                  colorShade="on-scheme"
                >
                  {wrong}
                </Paragraph>
              )}
            </>
          ) : (
            <>
              <Input
                {...field}
                label={label}
                iconLeftName="envelope"
                message={wrong || undefined}
                messageColor="danger"
                color={wrong ? 'danger' : undefined}
              />
              <Block mt="4" mb="0">
                <Button
                  type="submit"
                  color="primary"
                  isFullwidth
                  isLoading={isSending}
                >
                  {button}
                </Button>
              </Block>
            </>
          )}
        </form>
      )}
    </>
  );
}
