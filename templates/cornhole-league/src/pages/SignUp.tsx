import { useId, useState, type FormEvent } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import {
  Block,
  Box,
  Button,
  Checkbox,
  Column,
  Columns,
  DescriptionList,
  Flex,
  Icon,
  IconText,
  Input,
  Link,
  ListItem,
  Paragraph,
  Progress,
  RadioCard,
  Radios,
  SegmentedControl,
  Select,
  Span,
  Strong,
  Title,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { SectionBox } from '../blocks/section-box';
import { Page } from '../composites/Page';
import { PageHead } from '../composites/PageHead';
import {
  NEXT_SEASON,
  NEXT_FIRST_NIGHT,
  addDays,
  longDate,
  monthDay,
} from '../data/dates';
import { TEAMS, VENUES } from '../data/league';
import {
  SPOTS,
  signUps,
  type Night,
  type SignUp as Entry,
} from '../data/store';

const SHIRTS = ['Small', 'Medium', 'Large', 'XL', '2XL'];

const NIGHTS: Record<
  Night,
  { title: string; icon: string; text: string; when: string; where: string }
> = {
  thursday: {
    title: 'Thursday league',
    icon: 'moon',
    text: 'The main league, at the Grange Hall.',
    when: 'Thursdays, 7:00 PM',
    where: VENUES.grange.name,
  },
  sunday: {
    title: 'Sunday afternoons',
    icon: 'sun',
    text: 'A smaller, slower league at Millwheel Commons.',
    when: 'Sundays, 2:00 PM',
    where: VENUES.commons.name,
  },
};

const BLANK: Entry = {
  team: '',
  night: 'thursday',
  played: 'some',
  captain: '',
  captainEmail: '',
  partner: '',
  partnerEmail: '',
  phone: '',
  sub: '',
  captainShirt: 'Medium',
  partnerShirt: 'Medium',
  rules: false,
  results: true,
};

/** A sign-up with three things wrong, for the page that shows the form's errors. */
const SAMPLE: Entry = {
  ...BLANK,
  team: 'Porch Pounders',
  captain: 'Rosa Alvarez',
  captainEmail: 'rosa.alvarez@example.com',
  partner: 'Jesse Morrow',
  partnerEmail: 'jesse.morrow@example',
  phone: '(555) 014-2290',
  partnerShirt: 'Large',
};

type Field =
  | 'team'
  | 'captain'
  | 'captainEmail'
  | 'partner'
  | 'partnerEmail'
  | 'phone'
  | 'rules';

type Problems = Partial<Record<Field, { short: string; message: string }>>;

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);

function check(entry: Entry, taken: string[]): Problems {
  const problems: Problems = {};
  const team = entry.team.trim();
  if (!team) {
    problems.team = {
      short: 'Give your team a name',
      message: 'Enter a name for your team.',
    };
  } else if (taken.some(name => name.toLowerCase() === team.toLowerCase())) {
    problems.team = {
      short: 'Pick another team name',
      message: `${team} is already a team. Try another name.`,
    };
  }
  if (!entry.captain.trim()) {
    problems.captain = {
      short: "Enter the captain's name",
      message: "Enter the captain's name.",
    };
  }
  if (!isEmail(entry.captainEmail.trim())) {
    problems.captainEmail = {
      short: "Check the captain's email",
      message: 'Enter an email like name@example.com.',
    };
  }
  if (!entry.partner.trim()) {
    problems.partner = {
      short: "Enter your partner's name",
      message: "Enter your partner's name.",
    };
  }
  if (!isEmail(entry.partnerEmail.trim())) {
    problems.partnerEmail = {
      short: "Check your partner's email",
      message: 'Enter an email like name@example.com.',
    };
  }
  if (entry.phone.replace(/\D/g, '').length < 7) {
    problems.phone = {
      short: "Enter the captain's phone number",
      message: 'Enter a phone number we can call on a league night.',
    };
  }
  if (!entry.rules) {
    problems.rules = {
      short: "Tick the box to say you've read the rules",
      message: "Tick this to say you've read the rules.",
    };
  }
  return problems;
}

const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'];

function SignUpForm({ start, checked }: { start: Entry; checked: boolean }) {
  const id = useId();
  const navigate = useNavigate();
  const saved = signUps.use();
  const [entry, setEntry] = useState(start);
  const [showing, setShowing] = useState(checked);
  const taken = [...TEAMS.map(team => team.name), ...saved.map(s => s.team)];
  const problems = showing ? check(entry, taken) : {};
  const fields = Object.keys(problems) as Field[];
  const set = <K extends keyof Entry>(key: K, value: Entry[K]) =>
    setEntry(now => ({ ...now, [key]: value }));
  const text = (key: Field & keyof Entry) => ({
    id: `${id}-${key}`,
    value: String(entry[key]),
    onChange: (event: { target: { value: string } }) =>
      set(key, event.target.value as never),
    message: problems[key]?.message,
    messageColor: 'danger' as const,
    color: problems[key] ? ('danger' as const) : undefined,
    'aria-invalid': problems[key] ? true : undefined,
  });
  const night = NIGHTS[entry.night];
  const spots = SPOTS[entry.night];
  const filled =
    spots.taken + saved.filter(s => s.night === entry.night).length;
  const left = Math.max(0, spots.of - filled);
  const first = (name: string, fallback: string) =>
    name.trim().split(' ')[0] || fallback;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found = check(entry, taken);
    const firstProblem = (Object.keys(found) as Field[])[0];
    if (firstProblem) {
      setShowing(true);
      document.getElementById(`${id}-${firstProblem}`)?.focus();
      return;
    }
    signUps.set([...saved, { ...entry, team: entry.team.trim() }]);
    void navigate('/join/done');
  };

  return (
    <Page>
      <PageHead
        eyebrow={`${NEXT_SEASON} · sign-ups open`}
        icon="seedling"
        title="Sign up a team"
        text={`Ten league nights from ${monthDay(NEXT_FIRST_NIGHT)}, then playoff night. Bring a partner; we bring the boards and the bags.`}
      />
      <Columns gap="6">
        <Column>
          <form onSubmit={submit} noValidate aria-label="Sign up a team">
            {fields.length > 0 && (
              <Box
                shadow="shadowless"
                bgColor="danger"
                backgroundColorShade="soft"
                role="alert"
                mb="5"
              >
                <IconText
                  mb="2"
                  iconProps={{
                    name: 'circle-exclamation',
                    textColor: 'danger',
                  }}
                  display="inline-flex"
                  flexWrap="nowrap"
                >
                  <Strong textColor="danger" colorShade="on-scheme">
                    {COUNT[fields.length]}{' '}
                    {fields.length === 1 ? 'thing' : 'things'} to fix before we
                    can save your team
                  </Strong>
                </IconText>
                <UnorderedList ml="5">
                  {fields.map(field => (
                    <ListItem key={field}>
                      <Link href={`#${id}-${field}`}>
                        {problems[field]?.short}
                      </Link>
                    </ListItem>
                  ))}
                </UnorderedList>
              </Box>
            )}

            <SectionBox title="1. Your team" mb="5">
              <Input
                label="Team name"
                iconLeftName="people-group"
                autoComplete="off"
                {...text('team')}
                message={
                  problems.team?.message ??
                  'Keep it friendly; it goes on the standings.'
                }
                messageColor={problems.team ? 'danger' : undefined}
              />
              <Radios
                name={`${id}-night`}
                label="Which night?"
                value={entry.night}
                onChange={value => set('night', value as Night)}
              >
                <Columns isMultiline mb="0">
                  {(Object.keys(NIGHTS) as Night[]).map(key => (
                    <Column sizeTablet="half" key={key}>
                      <RadioCard
                        value={key}
                        color="primary"
                        title={
                          <IconText
                            iconProps={{ name: NIGHTS[key].icon }}
                            display="inline-flex"
                            flexWrap="nowrap"
                          >
                            <span>{NIGHTS[key].title}</span>
                          </IconText>
                        }
                        description={`${NIGHTS[key].text} ${NIGHTS[key].when}, ${SPOTS[key].of} spots.`}
                      />
                    </Column>
                  ))}
                </Columns>
              </Radios>
              <Block mt="4" mb="0">
                <Paragraph
                  textWeight="semibold"
                  mb="2"
                  id={`${id}-played-label`}
                >
                  How much have you played?
                </Paragraph>
                <SegmentedControl
                  color="primary"
                  aria-labelledby={`${id}-played-label`}
                  value={entry.played}
                  onChange={value => set('played', value as Entry['played'])}
                >
                  <SegmentedControl.Segment value="new">
                    New to it
                  </SegmentedControl.Segment>
                  <SegmentedControl.Segment value="some">
                    Played some
                  </SegmentedControl.Segment>
                  <SegmentedControl.Segment value="lots">
                    Bring it on
                  </SegmentedControl.Segment>
                </SegmentedControl>
                <Paragraph textSize="7" textColor="grey" mt="1">
                  We use this to spread new teams across both divisions.
                </Paragraph>
              </Block>
            </SectionBox>

            <SectionBox
              title="2. The two of you"
              note="The captain hears from us about schedules and scores."
              mb="5"
            >
              <Columns isMultiline mb="0">
                <Column sizeTablet="half">
                  <Input
                    label="Captain's name"
                    iconLeftName="user"
                    autoComplete="name"
                    {...text('captain')}
                  />
                </Column>
                <Column sizeTablet="half">
                  <Input
                    label="Captain's email"
                    type="email"
                    iconLeftName="envelope"
                    autoComplete="email"
                    {...text('captainEmail')}
                  />
                </Column>
                <Column sizeTablet="half">
                  <Input
                    label="Partner's name"
                    iconLeftName="user"
                    autoComplete="off"
                    {...text('partner')}
                  />
                </Column>
                <Column sizeTablet="half">
                  <Input
                    label="Partner's email"
                    type="email"
                    iconLeftName="envelope"
                    autoComplete="off"
                    {...text('partnerEmail')}
                  />
                </Column>
                <Column sizeTablet="half">
                  <Input
                    label="Captain's phone"
                    type="tel"
                    iconLeftName="phone"
                    autoComplete="tel"
                    {...text('phone')}
                    message={
                      problems.phone?.message ??
                      'Only for a night we have to call off.'
                    }
                    messageColor={problems.phone ? 'danger' : undefined}
                  />
                </Column>
                <Column sizeTablet="half">
                  <Input
                    label="A sub, if you have one"
                    iconLeftName="user-plus"
                    placeholder="Optional"
                    autoComplete="off"
                    id={`${id}-sub`}
                    value={entry.sub}
                    onChange={event => set('sub', event.target.value)}
                  />
                </Column>
              </Columns>
            </SectionBox>

            <SectionBox title="3. Shirts and the fine print" mb="5">
              <Columns isMultiline mb="4">
                <Column sizeTablet="half">
                  <Select
                    label={`${first(entry.captain, 'The captain')}'s shirt`}
                    iconLeftName="shirt"
                    isFullwidth
                    value={entry.captainShirt}
                    onChange={event => set('captainShirt', event.target.value)}
                  >
                    {SHIRTS.map(size => (
                      <option key={size}>{size}</option>
                    ))}
                  </Select>
                </Column>
                <Column sizeTablet="half">
                  <Select
                    label={`${first(entry.partner, 'Your partner')}'s shirt`}
                    iconLeftName="shirt"
                    isFullwidth
                    value={entry.partnerShirt}
                    onChange={event => set('partnerShirt', event.target.value)}
                  >
                    {SHIRTS.map(size => (
                      <option key={size}>{size}</option>
                    ))}
                  </Select>
                </Column>
              </Columns>
              <Block mb="3">
                <Checkbox
                  id={`${id}-rules`}
                  checked={entry.rules}
                  onChange={event => set('rules', event.target.checked)}
                  aria-invalid={problems.rules ? true : undefined}
                  aria-describedby={
                    problems.rules ? `${id}-rules-problem` : undefined
                  }
                >
                  We've read the{' '}
                  {/* In a tab of its own, so the form keeps what's typed. */}
                  <Link as={RouterLink} to="/rules" target="_blank">
                    league rules
                    <Span visibility="sr-only"> (opens in a new tab)</Span>
                  </Link>{' '}
                  and agree to play by them.
                </Checkbox>
                {problems.rules && (
                  <Paragraph
                    textSize="7"
                    textColor="danger"
                    mt="1"
                    id={`${id}-rules-problem`}
                  >
                    {problems.rules.message}
                  </Paragraph>
                )}
              </Block>
              <Checkbox
                checked={entry.results}
                onChange={event => set('results', event.target.checked)}
              >
                Send us the results email after each league night.
              </Checkbox>
            </SectionBox>

            <Flex alignItems="center" gap="4" flexWrap="wrap">
              <Button type="submit" color="primary" size="medium">
                <Icon name="paper-plane" />
                <span>Send our sign-up</span>
              </Button>
              <Paragraph textSize="7" textColor="grey">
                Nothing to pay now. $60 on the first night, at the venue.
              </Paragraph>
            </Flex>
          </form>
        </Column>

        <Column sizeDesktop="4">
          <Box mb="5">
            <Paragraph textSize="7" textColor="grey">
              {NEXT_SEASON}
            </Paragraph>
            <Title as="h2" textSize="5" mb="4">
              {night.title}
            </Title>
            <DescriptionList hasDividers orientation="horizontal">
              <DescriptionList.Item
                label="First night"
                value={
                  entry.night === 'thursday'
                    ? longDate(NEXT_FIRST_NIGHT)
                    : longDate(addDays(NEXT_FIRST_NIGHT, 3))
                }
              />
              <DescriptionList.Item
                label="Season"
                value="Ten weeks, then playoffs"
              />
              <DescriptionList.Item label="Where" value={night.where} />
              <DescriptionList.Item label="Fee" value="$60 a team" />
            </DescriptionList>
            <Flex justifyContent="space-between" mt="4" mb="1" textSize="7">
              <span>Spots taken</span>
              <Strong>
                {filled} of {spots.of}
              </Strong>
            </Flex>
            <Progress
              value={filled}
              max={spots.of}
              size="small"
              color="primary"
              aria-label={`${filled} of ${spots.of} spots taken`}
            />
            <Paragraph textSize="7" textColor="grey" mt="2">
              {left > 0
                ? `${left} ${left === 1 ? 'spot' : 'spots'} left. After that, a waitlist.`
                : 'Every spot is taken. Sign up to join the waitlist.'}
            </Paragraph>
          </Box>
          <Box
            bgColor="primary"
            backgroundColorShade="soft"
            shadow="shadowless"
          >
            <Title as="h2" textSize="6" mb="3">
              Included
            </Title>
            <Flex flexDirection="column" gap="2">
              {[
                ['table-cells-large', 'Regulation boards and bags'],
                ['shirt', 'A league shirt each'],
                ['trophy', 'A shot at the playoff night'],
              ].map(([icon, label]) => (
                <IconText
                  key={label}
                  iconProps={{
                    name: icon,
                    textColor: 'primary',
                    colorShade: 'on-scheme',
                  }}
                  display="inline-flex"
                  flexWrap="nowrap"
                >
                  <span>{label}</span>
                </IconText>
              ))}
            </Flex>
          </Box>
        </Column>
      </Columns>
    </Page>
  );
}

/** The sign-up form for next season. */
export function SignUp() {
  return <SignUpForm start={BLANK} checked={false} />;
}

/** The same form as it looks once it has been sent with three things wrong. */
export function SignUpCheck() {
  return <SignUpForm start={SAMPLE} checked />;
}
