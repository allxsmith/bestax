// A form to write to someone. It holds its own values, checks them, sums up
// what's wrong, and gives way to a thank-you once the page has sent it.
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  Block,
  Box,
  Button,
  Checkbox,
  Code,
  Column,
  Columns,
  DateInput,
  Flex,
  Icon,
  Input,
  Paragraph,
  RadioCard,
  Radios,
  SegmentedControl,
  Select,
  Span,
  StatusRegion,
  Strong,
  TextArea,
  Title,
} from '@allxsmith/bestax-bulma';
import { Link } from 'react-router';
import '@fortawesome/fontawesome-free/css/all.min.css';
import {
  DAY_FORMAT,
  EMPTY,
  NOT_A_DAY,
  findProblems,
  isNeeded,
  parseDay,
  startOfToday,
  startWith,
  toDate,
  toDay,
  type ContactField,
  type ContactTopic,
  type ContactValues,
  type ContactWording,
} from './contact';

export * from './contact';

/** What the page's `onSend` can hand back. */
export interface ContactResult {
  /** A reference the sender can quote, shown under the thank-you. */
  reference?: string;
}

type Words = ReactNode | ((values: ContactValues) => ReactNode);

export interface ContactFormProps {
  /**
   * Sends the message. The button waits on the promise, and the thank-you
   * follows it. If it throws, the form says so and keeps what was typed.
   */
  onSend: (
    values: ContactValues
  ) => Promise<ContactResult | void> | ContactResult | void;
  /** What it's about: cards, segments or a select. */
  topic?: {
    label: string;
    options: ContactTopic[];
    style?: 'cards' | 'segmented' | 'select';
    /** A select's first line, for no topic yet. */
    placeholder?: string;
    /** Whether one has to be picked. */
    required?: boolean;
  };
  /** Fields of the page's own, two across from a tablet up. */
  fields?: ContactField[];
  labels?: { name?: string; email?: string; message?: string };
  /** Font Awesome names for the icons in the name and the email. */
  icons?: { name?: string; email?: string };
  /** A checkbox under the message, off until it's ticked. */
  optIn?: string;
  /** What to say about a field with a problem, by its name. */
  wording?: ContactWording;
  /** The line under the count of problems. */
  problemsText?: ReactNode;
  submit?: { label: string; icon?: string };
  /** Makes the button the form's full width. */
  isWide?: boolean;
  /** A short line beside the button, such as who reads the messages. */
  foot?: ReactNode;
  /** Adds a Cancel button, for a form in a dialog. */
  onCancel?: () => void;
  /** Over the fields: a title and a line, say. The thank-you takes its place too. */
  heading?: ReactNode;
  /** `false` leaves out the Box, for a form in a frame of the page's own. */
  framed?: boolean;
  /** The message's height, in lines. */
  rows?: number;
  /** What the form opens with, such as a topic picked on another page. */
  initial?: Partial<ContactValues>;
  /** What takes the form's place once it's sent. */
  sent?: {
    title?: Words;
    text?: Words;
    /** A way on: a link with `to`, or the form again, empty, without it. */
    action?: { label: string; icon?: string; to?: string };
    level?: 'h2' | 'h3';
  };
}

const COUNTS = ['', 'One thing needs', 'Two things need', 'Three things need'];
const howMany = (count: number) => COUNTS[count] ?? `${count} things need`;

const read = (words: Words, values: ContactValues) =>
  typeof words === 'function' ? words(values) : words;

/** A tinted box over the fields that says what went wrong. */
function Trouble({
  title,
  text,
  boxRef,
}: {
  title: string;
  text: ReactNode;
  boxRef: RefObject<HTMLDivElement | null>;
}) {
  return (
    <Block>
      <div ref={boxRef} tabIndex={-1} role="alert">
        <Box
          shadow="shadowless"
          bgColor="danger"
          backgroundColorShade="soft"
          display="flex"
          gap="2"
          p="4"
          mb="0"
        >
          <Icon
            name="circle-exclamation"
            textColor="danger"
            colorShade="bold"
          />
          <div>
            <Strong textColor="danger" colorShade="bold">
              {title}
            </Strong>
            <Paragraph textColor="danger" colorShade="bold">
              {text}
            </Paragraph>
          </div>
        </Box>
      </div>
    </Block>
  );
}

/** What the form says aloud, with a new `id` each time. */
interface Said {
  id: string;
  field: string;
  text: string;
}
const sayText = ({ text }: Said) => text;

export function ContactForm({
  onSend,
  topic,
  fields = [],
  labels,
  icons,
  optIn,
  wording,
  problemsText = 'Fix the fields marked below, then send it again.',
  submit = { label: 'Send message', icon: 'paper-plane' },
  isWide,
  foot,
  onCancel,
  heading,
  framed = true,
  rows = 5,
  initial,
  sent,
}: ContactFormProps) {
  const id = useId();
  const start = () => startWith(initial, topic);
  const [values, setValues] = useState(start);
  const [problems, setProblems] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<'open' | 'sending' | 'failed' | 'sent'>(
    'open'
  );
  const [result, setResult] = useState<ContactResult>({});
  // What was sent, for the thank-you: a field can change while it's on its way.
  const [gone, setGone] = useState(EMPTY);
  const [tries, setTries] = useState(0);
  const troubleRef = useRef<HTMLDivElement>(null);
  const thanksRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [again, setAgain] = useState(0);

  // A send that fails takes focus to what's wrong, and a good one takes it
  // to the thanks, since the button that held it is gone.
  useEffect(() => {
    if (tries > 0) (troubleRef.current ?? thanksRef.current)?.focus();
  }, [tries]);
  // Another message starts at the form's first field.
  useEffect(() => {
    if (again > 0)
      formRef.current
        ?.querySelector<HTMLElement>('input, select, textarea')
        ?.focus();
  }, [again]);

  const style = topic?.style ?? 'select';
  const set = (next: Partial<ContactValues>) => {
    setValues(now => ({ ...now, ...next }));
    // A field that's being fixed drops its problem.
    const touched = Object.keys(next.extras ?? next);
    setProblems(now =>
      Object.fromEntries(
        Object.entries(now).filter(([field]) => !touched.includes(field))
      )
    );
  };
  /** A field one topic needs and the next doesn't drops its problem too. */
  const pickTopic = (value: string) => {
    set({ topic: value });
    const eased = fields.filter(
      extra => !isNeeded(extra, value) && !values.extras[extra.name]
    );
    setProblems(now =>
      Object.fromEntries(
        Object.entries(now).filter(
          ([name]) => !eased.some(extra => extra.name === name)
        )
      )
    );
  };
  // The date fields whose text wasn't a day. The field drops such text as it's
  // left, so the line under it says so, and the next try to send stops there.
  const [unread, setUnread] = useState<string[]>([]);
  // Why a date was refused, said as its field is left, since the focus has gone
  // by then. A send with things to fix doesn't clear it: the focus
  // goes to a summary that only counts them.
  const [said, setSaid] = useState<Said[]>([]);
  const linesRef = useRef(0);
  const setExtra = (name: string, value: string) => {
    setUnread(now => now.filter(other => other !== name));
    setSaid(now => now.filter(({ field }) => field !== name));
    setValues(now => ({ ...now, extras: { ...now.extras, [name]: value } }));
    setProblems(now =>
      Object.fromEntries(Object.entries(now).filter(([f]) => f !== name))
    );
  };

  // The day as focus leaves its text, emptied or on the way to the calendar's
  // button too, which the field itself doesn't read.
  const readDay = (name: string, typed: string) => {
    const day = parseDay(typed);
    const next = day ? toDay(day) : '';
    const same = next === (values.extras[name] ?? '');
    if (same && (next || !typed.trim()) && !unread.includes(name)) return;
    setExtra(name, next);
    if (!day && typed.trim()) {
      setUnread(now => [...now, name]);
      const id = String(++linesRef.current);
      setSaid(now => [...now, { id, field: name, text: NOT_A_DAY }]);
    }
  };

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (status === 'sending') return;
    const found = findProblems(values, {
      fields,
      needsTopic: topic?.required,
      topicFirst: style !== 'select',
      wording,
    });
    for (const name of unread)
      if (fields.some(extra => extra.name === name)) found[name] = NOT_A_DAY;
    setProblems(found);
    if (Object.keys(found).length > 0) {
      setStatus('open');
      setTries(n => n + 1);
      return;
    }
    setStatus('sending');
    setGone(values);
    try {
      setResult((await onSend(values)) ?? {});
      setStatus('sent');
    } catch {
      setStatus('failed');
    }
    setTries(n => n + 1);
  };

  const field = (name: string) => ({
    id: `${id}-${name}`,
    message: problems[name],
    messageColor: 'danger' as const,
    color: problems[name] ? ('danger' as const) : undefined,
    'aria-invalid': problems[name] ? true : undefined,
  });
  const optional = (label: string, needed: boolean) =>
    needed ? (
      label
    ) : (
      <>
        {label}{' '}
        <Span textColor="grey" textWeight="normal" textSize="7">
          Optional
        </Span>
      </>
    );

  if (status === 'sent') {
    const action = sent?.action;
    const thanks = (
      <div ref={thanksRef} tabIndex={-1}>
        <Block textAlign="centered" py="5" mb="0">
          <Box
            shadow="shadowless"
            bgColor="success"
            backgroundColorShade="soft"
            radius="rounded"
            display="inline-flex"
            p="4"
            mb="4"
          >
            <Icon
              name="paper-plane"
              size="medium"
              textColor="success"
              colorShade="bold"
            />
          </Box>
          <Title as={sent?.level ?? 'h2'} textSize="4" mb="3">
            {read(sent?.title ?? 'Message sent', gone)}
          </Title>
          <Paragraph>
            {read(
              sent?.text ??
                (({ email }) => `Thanks. We’ll write back to ${email}.`),
              gone
            )}
          </Paragraph>
          {result.reference && (
            <Paragraph mt="4">
              Reference <Code>{result.reference}</Code>
            </Paragraph>
          )}
          {action && (
            <Block mt="5" mb="0">
              {action.to ? (
                <Button as={Link} to={action.to}>
                  {action.icon && <Icon name={action.icon} />}
                  <span>{action.label}</span>
                </Button>
              ) : (
                <Button
                  onClick={() => {
                    setValues(start());
                    setStatus('open');
                    setAgain(n => n + 1);
                  }}
                >
                  {action.icon && <Icon name={action.icon} />}
                  <span>{action.label}</span>
                </Button>
              )}
            </Block>
          )}
        </Block>
      </div>
    );
    return framed ? <Box mb="0">{thanks}</Box> : thanks;
  }

  const topicLabel = topic && optional(topic.label, Boolean(topic.required));
  const picker =
    topic &&
    (style === 'cards' ? (
      <Block>
        <Radios
          name={`${id}-topic`}
          label={topicLabel}
          value={values.topic}
          onChange={pickTopic}
          message={problems.topic}
          messageColor="danger"
          aria-invalid={problems.topic ? true : undefined}
        >
          {topic.options.map(option => (
            <RadioCard
              key={option.value}
              value={option.value}
              color="primary"
              title={
                <Flex justifyContent="space-between" gap="1">
                  <span>{option.title}</span>
                  {option.icon && (
                    <Icon
                      name={option.icon}
                      textColor={
                        option.value === values.topic ? 'primary' : 'grey'
                      }
                      colorShade={
                        option.value === values.topic ? 'on-scheme' : undefined
                      }
                    />
                  )}
                </Flex>
              }
              description={option.text}
            />
          ))}
        </Radios>
      </Block>
    ) : style === 'segmented' ? (
      <Block>
        <Paragraph id={`${id}-topic-label`} textWeight="semibold" mb="2">
          {topicLabel}
        </Paragraph>
        <SegmentedControl
          aria-labelledby={`${id}-topic-label`}
          aria-describedby={problems.topic ? `${id}-topic-problem` : undefined}
          aria-invalid={problems.topic ? true : undefined}
          color="primary"
          value={values.topic || null}
          onChange={pickTopic}
        >
          {topic.options.map(option => (
            <SegmentedControl.Segment key={option.value} value={option.value}>
              {option.icon && <Icon name={option.icon} />}
              <span>{option.title}</span>
            </SegmentedControl.Segment>
          ))}
        </SegmentedControl>
        {problems.topic && (
          <Paragraph
            id={`${id}-topic-problem`}
            textSize="7"
            textColor="danger"
            colorShade="on-scheme"
            mt="1"
          >
            {problems.topic}
          </Paragraph>
        )}
      </Block>
    ) : (
      <Select
        label={topicLabel}
        isFullwidth
        value={values.topic}
        required={topic.required}
        onChange={event => pickTopic(event.target.value)}
        {...field('topic')}
      >
        <option value="">{topic.placeholder ?? 'Choose a topic'}</option>
        {topic.options.map(option => (
          <option key={option.value} value={option.value}>
            {option.title}
          </option>
        ))}
      </Select>
    ));

  const own = (extra: ContactField) => {
    const needed = isNeeded(extra, values.topic);
    const value = values.extras[extra.name] ?? '';
    const shared = {
      label: optional(extra.label, needed),
      iconLeftName: extra.icon,
      required: needed,
      ...field(extra.name),
    };
    if (extra.kind === 'select')
      return (
        <Select
          {...shared}
          isFullwidth
          value={value}
          onChange={event => setExtra(extra.name, event.target.value)}
        >
          <option value="">{extra.placeholder ?? 'Choose one'}</option>
          {extra.options?.map(option => (
            <option key={option}>{option}</option>
          ))}
        </Select>
      );
    if (extra.kind === 'date') {
      const problem =
        problems[extra.name] ??
        (unread.includes(extra.name) ? NOT_A_DAY : undefined);
      return (
        <>
          {/* An Intl format makes the field plain text, read whole as it's
              left. The calendar opens from its button, since one that opened
              with the field would take the focus from anyone typing. A phone
              gets the same field. */}
          <DateInput
            {...shared}
            placeholder={extra.placeholder ?? 'MM/DD/YYYY'}
            format={DAY_FORMAT}
            locale="en-US"
            parse={parseDay}
            openOnFocus={false}
            mobileNative={false}
            min={extra.notPast ? startOfToday() : undefined}
            value={value ? toDate(value) : null}
            onChange={day => setExtra(extra.name, day ? toDay(day) : '')}
            onBlur={event => readDay(extra.name, event.target.value)}
            // Always a line here: one that came as the field is left would
            // move the button out from under the click that left it.
            message={problem ?? 'As MM/DD/YYYY'}
            messageColor={problem ? 'danger' : undefined}
            color={problem ? 'danger' : undefined}
            aria-invalid={problem ? true : undefined}
          />
          {/* The calendar only changes a day, so an optional one gets a way out. */}
          {value && !needed && (
            <Button
              type="button"
              size="small"
              color="ghost"
              onClick={() => {
                setExtra(extra.name, '');
                document.getElementById(shared.id)?.focus();
              }}
            >
              <Icon name="xmark" />
              <span>Clear {extra.label.toLowerCase()}</span>
            </Button>
          )}
        </>
      );
    }
    return (
      <Input
        {...shared}
        placeholder={extra.placeholder}
        value={value}
        onChange={event => setExtra(extra.name, event.target.value)}
      />
    );
  };

  const count = Object.keys(problems).length;
  const lower = [
    ...(topic && style === 'select' ? [{ key: 'topic', node: picker }] : []),
    ...fields.map(extra => ({ key: extra.name, node: own(extra) })),
  ];
  const form = (
    <form ref={formRef} noValidate onSubmit={send}>
      <StatusRegion items={said} describe={sayText} />
      {heading && <Block mb="5">{heading}</Block>}
      {status === 'failed' ? (
        <Trouble
          boxRef={troubleRef}
          title="That didn’t send"
          text="Nothing you wrote is lost. Try again in a moment."
        />
      ) : (
        count > 0 && (
          <Trouble
            boxRef={troubleRef}
            title={`${howMany(count)} a look`}
            text={problemsText}
          />
        )
      )}
      {style !== 'select' && picker}
      <Columns isMultiline gap="3">
        <Column sizeTablet="half">
          <Input
            label={labels?.name ?? 'Your name'}
            iconLeftName={icons?.name ?? 'user'}
            autoComplete="name"
            required
            value={values.name}
            onChange={event => set({ name: event.target.value })}
            {...field('name')}
          />
        </Column>
        <Column sizeTablet="half">
          <Input
            label={labels?.email ?? 'Email'}
            type="email"
            iconLeftName={icons?.email ?? 'envelope'}
            autoComplete="email"
            required
            value={values.email}
            onChange={event => set({ email: event.target.value })}
            {...field('email')}
          />
        </Column>
        {lower.map(({ key, node }, k) => (
          // The last of an odd number has the row to itself.
          <Column
            key={key}
            sizeTablet={
              k === lower.length - 1 && lower.length % 2 === 1 ? 'full' : 'half'
            }
          >
            {node}
          </Column>
        ))}
        <Column size="full">
          <TextArea
            label={labels?.message ?? 'Message'}
            rows={rows}
            required
            value={values.message}
            onChange={event => set({ message: event.target.value })}
            {...field('message')}
          />
        </Column>
      </Columns>
      {optIn && (
        <Block>
          <Checkbox
            checked={values.optIn}
            onChange={event => set({ optIn: event.target.checked })}
          >
            {optIn}
          </Checkbox>
        </Block>
      )}
      <Flex
        flexWrap="wrap"
        alignItems="center"
        justifyContent="space-between"
        gap="2"
      >
        {foot && (
          <Paragraph textSize="7" textColor="grey" mb="0">
            {foot}
          </Paragraph>
        )}
        <Flex gap="1" flexGrow={isWide ? '1' : undefined}>
          {onCancel && (
            <Button type="button" onClick={onCancel}>
              Cancel
            </Button>
          )}
          <Button
            type="submit"
            color="primary"
            isFullwidth={isWide}
            isLoading={status === 'sending'}
          >
            {submit.icon && <Icon name={submit.icon} />}
            <span>{submit.label}</span>
          </Button>
        </Flex>
      </Flex>
    </form>
  );
  return framed ? <Box mb="0">{form}</Box> : form;
}
