import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useWatch } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router';
import { z } from 'zod';
import {
  Avatar,
  Block,
  Box,
  Checkbox,
  Column,
  Columns,
  Container,
  Content,
  DateInput,
  Divider,
  Fieldset,
  Flex,
  Icon,
  IconText,
  Input,
  Link,
  Paragraph,
  RadioCard,
  Radios,
  Section,
  SegmentedControl,
  Select,
  Span,
  StatusRegion,
  Strong,
  Tag,
  TextArea,
  Title,
} from '@allxsmith/bestax-bulma';
import { Form, FormField, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { PaleTag } from '../blocks/pale-tones';
import { Callout, useSession } from '../blocks/auth-kit';
import { NightPanel } from '../composites/NightPanel.tsx';
import { PageHead } from '../composites/PageHead.tsx';
import { CHILDREN, NEXT, SIGNED_UP } from '../data/content.ts';
import {
  DAY_FORMAT,
  fullMonthDay,
  monthDay,
  parseDay,
  seasonStart,
  toField,
  today,
} from '../data/dates.ts';
import { GROUPS, LEARN_TO_PLAY, NEXT_SEASON, TOWNS } from '../data/league.ts';
import {
  saveRegistration,
  useRegistrations,
  type Registration,
} from '../store.ts';

/** The year next season starts in, which the programs' birth years count from. */
const START = seasonStart(today(), true);

const PROGRAMS = [
  { id: 'learn', ...LEARN_TO_PLAY },
  ...GROUPS.map(group => ({ ...group, id: group.id as string })),
];

/** The program a birth date puts a player in next season, if any. */
function programFor(born: string) {
  const year = Number(born.slice(0, 4));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(born) || !year) return null;
  const turns = START - year;
  return (
    PROGRAMS.find(
      program => turns >= program.turns[0] && turns <= program.turns[1]
    ) ?? null
  );
}

const bornIn = (turns: [number, number]) =>
  `Born ${START - turns[1]} to ${START - turns[0]}`.replace(
    /(\d+) to (\d+)/,
    (_all, first: string, last: string) =>
      Number(last) - Number(first) === 1
        ? `${first} or ${last}`
        : `${first} to ${last}`
  );

const JERSEYS = [
  'Youth small',
  'Youth medium',
  'Youth large',
  'Youth extra large',
  'Adult small',
  'Adult medium',
];

const HELPS = [
  'Scorekeeping or the clock',
  'The snack bar',
  'Assistant coaching',
  'Tournament weekends',
];

const money = (amount: number) =>
  amount < 0 ? `−$${-amount}` : `$${amount.toLocaleString('en-US')}`;

// One line, as the line it takes the place of is.
const ENTER_BORN = 'Enter a birth date as MM/DD/YYYY.';

/** What a registration has to have, with what to say beside the field when it doesn't. */
const schema = z
  .object({
    first: z.string().trim().min(1, "Enter the player's first name."),
    last: z.string().trim().min(1, "Enter the player's last name."),
    born: z.string().superRefine((born, context) => {
      if (programFor(born)) return;
      context.addIssue({
        code: 'custom',
        message: born
          ? `Check the year: we take ${START - 13} to ${START - 5}.`
          : ENTER_BORN,
      });
    }),
    town: z.string(),
    plays: z.string(),
    jersey: z.string(),
    guardian: z.string().trim(),
    guardianPhone: z.string().trim(),
    health: z.string().trim(),
    helps: z.array(z.string()),
    pay: z.string(),
    conduct: z
      .boolean()
      .refine(yes => yes, 'Agree to the code of conduct to register.'),
    financialHelp: z.boolean(),
  })
  .superRefine(({ guardian, guardianPhone }, context) => {
    const digits = guardianPhone.replace(/\D/g, '').length;
    if ((!guardian && !guardianPhone) || digits >= 10) return;
    context.addIssue({
      code: 'custom',
      path: ['guardianPhone'],
      message: 'Enter a full phone number, like (555) 017-9902.',
    });
  });

type Values = z.output<typeof schema>;

const BLANK: Values = {
  first: '',
  last: '',
  born: '',
  town: 'kettle-bend',
  plays: 'skater',
  jersey: 'Youth medium',
  guardian: '',
  guardianPhone: '',
  health: '',
  helps: [],
  pay: 'rink',
  conduct: false,
  financialHelp: false,
};

/** What the form starts with: the family's player it is for, or nothing. */
function starting(player: string | null, saved: Registration[]): Values {
  const child = CHILDREN.find(one => one.id === player);
  const earlier = saved.find(one => one.child === player);
  if (earlier) return { ...BLANK, ...earlier, conduct: false };
  if (!child) return BLANK;
  const group = GROUPS.find(one => one.id === child.group)!;
  return {
    ...BLANK,
    first: child.first,
    last: child.last,
    // Old enough to stay in the same age group for one more season.
    born: `${START - group.turns[1]}-05-14`,
    town: child.town,
    jersey: child.group === 'u10' ? 'Youth medium' : 'Youth large',
    guardian: 'Sam Ellery',
    guardianPhone: '(555) 017-9902',
    helps: [HELPS[0]],
  };
}

/** What the error summary calls each problem, in the form's order. */
const SUMMARY: [key: keyof Values, words: (first: string) => string][] = [
  ['first', () => "Add the player's first name"],
  ['last', () => "Add the player's last name"],
  ['born', first => `Check ${first || 'the player'}'s birth date`],
  ['guardianPhone', () => "Check the second guardian's phone number"],
  ['conduct', () => 'Agree to the code of conduct'],
];

const COUNTS = [
  '',
  'One thing',
  'Two things',
  'Three things',
  'Four things',
  'Five things',
];

/** A section of the form: its number on a disc, its title and a line under it. */
function Step({
  n,
  title,
  text,
  children,
}: {
  n: number;
  title: string;
  text?: string;
  children: ReactNode;
}) {
  return (
    <Box>
      <Fieldset
        variant="unstyled"
        legend={
          <Flex alignItems="flex-start" gap="3" mb="4">
            <Tag color="primary" isRounded size="medium" aria-hidden>
              {n}
            </Tag>
            <Block mb="0">
              <Title as="h2" textSize="4" mb="1">
                {title}
              </Title>
              {text && (
                <Paragraph textSize="7" textColor="grey" textWeight="normal">
                  {text}
                </Paragraph>
              )}
            </Block>
          </Flex>
        }
      >
        {children}
      </Fieldset>
    </Box>
  );
}

/**
 * The form for one player: `/register` is for the family's player who isn't
 * signed up yet, or a blank one once they all are, `?player=noah` for another
 * of theirs, and `?player=new` always a blank one. Each is a form of its own, so moving between them starts afresh.
 */
export function Register() {
  const [params] = useSearchParams();
  const session = useSession();
  const saved = useRegistrations(session?.user.id);
  // Picked as the page opens, so sending the form doesn't swap it for the next child's.
  const [next] = useState(
    () =>
      CHILDREN.find(
        child =>
          child.id !== SIGNED_UP && !saved.some(one => one.child === child.id)
      )?.id ?? 'new'
  );
  const player = params.get('player') ?? next;
  return <RegisterForm key={player} player={player} />;
}

/** The same form as it looks once it has been sent with three things wrong. */
export function RegisterCheck() {
  return <RegisterForm player="iris" checked />;
}

/** What the form says aloud, with a new `id` each time. */
interface Said {
  id: string;
  text: string;
}
const sayText = ({ text }: Said) => text;

function RegisterForm({
  player,
  checked = false,
}: {
  player: string;
  /** Opens with a birth date missing, half a phone number and no agreement. */
  checked?: boolean;
}) {
  const id = useId();
  const navigate = useNavigate();
  const session = useSession();
  const saved = useRegistrations(session?.user.id);
  const form = useForm({
    schema,
    defaultValues: checked
      ? { ...starting(player, []), born: '', guardianPhone: '555 01' }
      : starting(player, saved),
    // The page that opens with things to fix clears each as it's fixed, as a
    // form that has been sent does.
    mode: checked ? 'onChange' : 'onSubmit',
    // The summary takes the focus, not the first field.
    shouldFocusError: false,
  });
  const { errors, submitCount } = form.formState;
  const [first, last, born, townId, pay] = useWatch({
    control: form.control,
    name: ['first', 'last', 'born', 'town', 'pay'],
  });

  // What the summary lists: the problems found on opening or on sending. It
  // keeps them until the next try, so the form doesn't move as one is fixed.
  const [listed, setListed] = useState<typeof SUMMARY>([]);
  const list = useCallback(
    () => setListed(SUMMARY.filter(([key]) => form.getFieldState(key).invalid)),
    [form]
  );
  useEffect(() => {
    if (checked) void form.trigger().then(list);
  }, [checked, form, list]);
  // The summary takes focus, so a screen reader starts from it.
  useEffect(() => {
    if (submitCount === 0) return;
    // A frame later, since Safari doesn't scroll to what was only just added.
    const frame = requestAnimationFrame(() =>
      document.getElementById(`${id}-summary`)?.focus()
    );
    return () => cancelAnimationFrame(frame);
  }, [id, submitCount]);

  // Why a date was refused, said as its field is left, since the focus has gone
  // by then. A send with things to fix doesn't clear it: the summary
  // that takes the focus says to check the date, and not how to write it.
  const [said, setSaid] = useState<Said[]>([]);
  const linesRef = useRef(0);
  const say = (text: string) =>
    setSaid([{ id: String(++linesRef.current), text }]);

  // The birth date as focus leaves its text, on the way to the calendar's
  // button too, which the field itself doesn't read.
  const readBorn = (typed: string, setBorn: (born: string) => void) => {
    const day = parseDay(typed);
    const next = day ? toField(day) : '';
    if (next === born && (next || !typed.trim())) return;
    setBorn(next);
    if (!next && typed.trim()) {
      form.setError('born', { message: ENTER_BORN });
      say(ENTER_BORN);
    }
  };

  const program = programFor(born);
  const placed = program && `Plays ${program.label} in ${NEXT_SEASON}`;
  const name = first.trim();
  const short = name
    ? `${name}${last.trim() ? ` ${last.trim()[0].toUpperCase()}.` : ''}`
    : 'Your player';
  const town = TOWNS.find(one => one.id === townId)!;
  // A new player's id is a count, so fixing a name later keeps the same one.
  const child = player === 'new' ? `new-${saved.length + 1}` : player;
  // The family's first player signed up pays the whole fee, and each after it less.
  const second = child !== SIGNED_UP;
  const lines: [string, number][] = program
    ? [
        [`${program.label} season`, program.fee],
        ['Early rate', -40],
        ...(second ? ([['Second child', -50]] as [string, number][]) : []),
      ]
    : [];
  const total = lines.reduce((sum, [, amount]) => sum + amount, 0);

  const submit = ({ conduct: _agreed, ...values }: Values) => {
    if (!program) return;
    saveRegistration({
      ...values,
      account: session?.user.id ?? '',
      child,
      program: program.label,
      total,
    });
    void navigate(`/register/done?player=${child}`);
  };

  return (
    <Section>
      <Container>
        <PageHead
          eyebrow={`${NEXT_SEASON} · early rate until ${monthDay(NEXT.earlyRateEnds)}`}
          icon="pen-to-square"
          title="Register a player"
          text="One form for each child. We place players on their town's team after the evaluation skate."
        />
        <Form
          form={form}
          onSubmit={submit}
          onInvalid={list}
          aria-label="Register a player"
        >
          <Columns isDesktop gap="5">
            <Column>
              {listed.length > 0 && (
                <Box
                  id={`${id}-summary`}
                  tabIndex={-1}
                  role="alert"
                  shadow="shadowless"
                  bgColor="danger"
                  backgroundColorShade="soft"
                  data-testid="error-summary"
                >
                  <IconText
                    display="inline-flex"
                    flexWrap="nowrap"
                    textColor="danger"
                    colorShade="bold"
                    textWeight="semibold"
                    iconProps={{ name: 'circle-exclamation' }}
                  >
                    {COUNTS[listed.length]} to fix before we can save this
                    registration
                  </IconText>
                  <Content mt="2">
                    <ul>
                      {listed.map(([key, words]) => (
                        <li key={key}>
                          <Link
                            href={`#${id}-${key}`}
                            textColor="danger"
                            colorShade="bold"
                          >
                            {words(name)}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </Content>
                </Box>
              )}
              <Step
                n={1}
                title="The player"
                text="Shown on rosters as a first name and last initial, never with a photo."
              >
                <Columns isMultiline gap="4">
                  <Column sizeTablet="half">
                    <Input
                      label="First name"
                      required
                      id={`${id}-first`}
                      bind={form.field('first')}
                    />
                  </Column>
                  <Column sizeTablet="half">
                    <Input
                      label="Last name"
                      required
                      id={`${id}-last`}
                      bind={form.field('last')}
                    />
                  </Column>
                  <Column sizeTablet="half">
                    {/* A phone gets the same field as a laptop. An Intl
                        format makes it plain text, read whole as it's left,
                        so a leap day comes out right and half a date isn't
                        one. */}
                    <FormField
                      name="born"
                      control={form.control}
                      render={({
                        field: {
                          value,
                          onChange,
                          onBlur: _onBlur,
                          message,
                          ...field
                        },
                      }) => {
                        const setBorn = (next: string) => {
                          form.clearErrors('born');
                          onChange(next);
                          setSaid([]);
                        };
                        return (
                          <DateInput
                            label="Birth date"
                            format={DAY_FORMAT}
                            locale="en-US"
                            placeholder="MM/DD/YYYY"
                            parse={parseDay}
                            iconLeftName="cake-candles"
                            triggerIconName="calendar-day"
                            openOnFocus={false}
                            mobileNative={false}
                            required
                            {...field}
                            id={`${id}-born`}
                            value={parseDay(value)}
                            onChange={day => setBorn(day ? toField(day) : '')}
                            onBlur={event =>
                              readBorn(event.target.value, setBorn)
                            }
                            // Always a line here: one that came as the field is
                            // left would move the button out from under the click
                            // that left it.
                            message={message ?? placed ?? 'As MM/DD/YYYY'}
                            messageColor={
                              message
                                ? 'danger'
                                : placed
                                  ? 'success'
                                  : undefined
                            }
                          />
                        );
                      }}
                    />
                    <StatusRegion items={said} describe={sayText} />
                    <Span className="is-sr-only" role="status">
                      {!errors.born && placed}
                    </Span>
                  </Column>
                  <Column sizeTablet="half">
                    <Select
                      label="Town"
                      isFullwidth
                      bind={form.field('town')}
                      message="Players join the team for the town they live in."
                      id={`${id}-town`}
                    >
                      {TOWNS.map(one => (
                        <option key={one.id} value={one.id}>
                          {one.name}
                        </option>
                      ))}
                    </Select>
                  </Column>
                  <Column sizeTablet="half">
                    <Paragraph id={`${id}-plays`} textWeight="semibold" mb="2">
                      Plays as
                    </Paragraph>
                    <FormField
                      name="plays"
                      control={form.control}
                      render={({ field: { value, onChange, onBlur, ref } }) => (
                        <SegmentedControl
                          ref={ref}
                          aria-labelledby={`${id}-plays`}
                          color="primary"
                          value={value}
                          onChange={onChange}
                          onBlur={onBlur}
                        >
                          <SegmentedControl.Segment value="skater">
                            Skater
                          </SegmentedControl.Segment>
                          <SegmentedControl.Segment value="goalie">
                            Goalie
                          </SegmentedControl.Segment>
                          <SegmentedControl.Segment value="unsure">
                            Not sure yet
                          </SegmentedControl.Segment>
                        </SegmentedControl>
                      )}
                    />
                  </Column>
                  <Column sizeTablet="half">
                    <Select
                      label="Jersey size"
                      isFullwidth
                      bind={form.field('jersey')}
                      id={`${id}-jersey`}
                    >
                      {JERSEYS.map(size => (
                        <option key={size}>{size}</option>
                      ))}
                    </Select>
                  </Column>
                </Columns>
              </Step>

              <Step
                n={2}
                title="Program"
                text="Set by the birth year. Learn to Play is for new skaters under eight."
              >
                <Radios
                  name={`${id}-program`}
                  value={program?.id ?? ''}
                  onChange={() => undefined}
                  label="Program"
                  labelProps={{ className: 'is-sr-only' }}
                >
                  <Columns isMultiline gap="3">
                    {PROGRAMS.map(one => (
                      <Column key={one.id} sizeTablet="half">
                        <RadioCard
                          value={one.id}
                          color="primary"
                          disabled={one.id !== program?.id}
                          title={one.label}
                          description={
                            <>
                              {bornIn(one.turns)}
                              <br />
                              <Strong>{money(one.fee)}</Strong> a season
                              <br />
                              {/* Each card keeps this line's room, so the
                                  form below stays put as a date is read. */}
                              <Span
                                visibility={
                                  one.id === program?.id && name
                                    ? undefined
                                    : 'invisible'
                                }
                              >
                                Matches {name || 'the player'}'s birth year
                              </Span>
                            </>
                          }
                        />
                      </Column>
                    ))}
                  </Columns>
                </Radios>
              </Step>

              <Step
                n={3}
                title="Guardians"
                text="From your account. Add a second guardian if you share pick-ups."
              >
                <Box shadow="shadowless" bgColor="scheme-main-bis" p="3">
                  <Flex alignItems="center" gap="3">
                    <Avatar
                      name={session?.user.name ?? 'You'}
                      size={40}
                      color="primary"
                      aria-hidden
                    />
                    <Block mb="0" flexGrow="1">
                      <Paragraph textWeight="semibold">
                        {session?.user.name}
                      </Paragraph>
                      <Paragraph textSize="7" textColor="grey">
                        {session?.user.email}
                      </Paragraph>
                    </Block>
                    <PaleTag color="primary">You</PaleTag>
                  </Flex>
                </Box>
                <Columns isMultiline gap="4">
                  <Column sizeTablet="half">
                    <Input
                      label="Second guardian"
                      iconLeftName="user"
                      autoComplete="off"
                      id={`${id}-guardian`}
                      // The phone number is only asked for beside a name.
                      bind={form.field('guardian', {
                        rules: { deps: ['guardianPhone'] },
                      })}
                    />
                  </Column>
                  <Column sizeTablet="half">
                    <Input
                      label="Their phone"
                      type="tel"
                      iconLeftName="phone"
                      autoComplete="off"
                      id={`${id}-guardianPhone`}
                      bind={form.field('guardianPhone')}
                    />
                  </Column>
                  <Column size="full">
                    <TextArea
                      label="Health notes for the coaches"
                      rows={3}
                      placeholder="Allergies or anything a coach should know"
                      bind={form.field('health')}
                      message="Seen only by the head coach and the team manager."
                      id={`${id}-health`}
                    />
                  </Column>
                </Columns>
              </Step>

              <Step n={4} title="Volunteering and payment">
                <Paragraph textWeight="semibold" mb="2">
                  We can help with
                </Paragraph>
                <FormField
                  name="helps"
                  control={form.control}
                  render={({ field: { value, onChange, onBlur } }) => (
                    <Columns isMultiline gap="2">
                      {HELPS.map(help => (
                        <Column key={help} sizeTablet="half">
                          <Checkbox
                            checked={value.includes(help)}
                            onBlur={onBlur}
                            onChange={event =>
                              onChange(
                                event.target.checked
                                  ? [...value, help]
                                  : value.filter(one => one !== help)
                              )
                            }
                          >
                            {' '}
                            {help}
                          </Checkbox>
                        </Column>
                      ))}
                    </Columns>
                  )}
                />
                <Paragraph id={`${id}-pay`} textWeight="semibold" mb="2">
                  Pay
                </Paragraph>
                <FormField
                  name="pay"
                  control={form.control}
                  render={({ field: { value, onChange, onBlur, ref } }) => (
                    <SegmentedControl
                      ref={ref}
                      aria-labelledby={`${id}-pay`}
                      color="primary"
                      value={value}
                      onChange={onChange}
                      onBlur={onBlur}
                    >
                      <SegmentedControl.Segment value="rink">
                        At the rink
                      </SegmentedControl.Segment>
                      <SegmentedControl.Segment value="later">
                        Pay later
                      </SegmentedControl.Segment>
                    </SegmentedControl>
                  )}
                />
                <Paragraph textSize="7" textColor="grey" mt="2">
                  {pay === 'rink'
                    ? 'In full at the office window on the day of the evaluation skate.'
                    : 'In three parts through the season. The office sends the dates.'}{' '}
                  This form takes no card.
                </Paragraph>
                <Divider />
                <Block mb="2">
                  <Checkbox
                    id={`${id}-conduct`}
                    required
                    bind={form.field('conduct')}
                  >
                    {' '}
                    We agree to the league's code of conduct for players and
                    families.
                  </Checkbox>
                </Block>
                <Checkbox bind={form.field('financialHelp')}>
                  {' '}
                  Tell us about financial help; we'll write to you privately.
                </Checkbox>
                <Flex alignItems="center" flexWrap="wrap" gap="3" mt="5">
                  <FormSubmit color="primary" size="medium">
                    <Icon name="check" />
                    <span>Register {name || 'this player'}</span>
                  </FormSubmit>
                  <Span textSize="7" textColor="grey">
                    Nothing is charged today.
                  </Span>
                </Flex>
              </Step>
            </Column>

            <Column sizeDesktop="4">
              <Box
                p="0"
                overflow="clipped"
                aria-label="Fee summary"
                role="complementary"
              >
                <NightPanel p="5">
                  <Paragraph textSize="7">{NEXT_SEASON} registration</Paragraph>
                  <Title as="p" textSize="4" textColor="white" mb="1">
                    {short}
                  </Title>
                  <Paragraph textSize="7">
                    {program ? `${program.label} · ` : ''}
                    {town.name}
                  </Paragraph>
                </NightPanel>
                <Block p="5" mb="0">
                  {program ? (
                    <>
                      {lines.map(([label, amount]) => (
                        <Flex key={label} justifyContent="space-between" mb="2">
                          <Span>{label}</Span>
                          <Span
                            textWeight="medium"
                            textColor={amount < 0 ? 'success' : undefined}
                            colorShade={amount < 0 ? 'on-scheme' : undefined}
                          >
                            {money(amount)}
                          </Span>
                        </Flex>
                      ))}
                      <Divider my="3" />
                      <Flex justifyContent="space-between" mb="2">
                        <Strong>Total</Strong>
                        <Strong data-testid="total">{money(total)}</Strong>
                      </Flex>
                      <Paragraph textSize="7" textColor="grey">
                        {pay === 'rink'
                          ? `Paid at the rink on ${fullMonthDay(NEXT.evaluation)}, by card or check at the office window.`
                          : `Pay later: three parts of $${(total / 3).toFixed(2)}, on dates the office sends.`}
                      </Paragraph>
                    </>
                  ) : (
                    <Paragraph textColor="grey">
                      Enter a birth date and the fee shows here.
                    </Paragraph>
                  )}
                </Block>
              </Box>
              <Callout icon="route" tone="primary" title="What comes next">
                <Span display="block">
                  Evaluation skate, {fullMonthDay(NEXT.evaluation)}
                </Span>
                <Span display="block">
                  Team placement by {fullMonthDay(NEXT.placement)}
                </Span>
                <Span display="block">
                  First practices the week of {fullMonthDay(NEXT.practices)}
                </Span>
              </Callout>
            </Column>
          </Columns>
        </Form>
      </Container>
    </Section>
  );
}
