import { useEffect, useId, useMemo } from 'react';
import { useWatch } from 'react-hook-form';
import { Link as RouterLink, useNavigate } from 'react-router';
import { z } from 'zod';
import {
  Block,
  Box,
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
import { Form, FormField, FormSubmit, useForm } from '@allxsmith/bestax-forms';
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

// Trimmed first, since a phone can fill in an address with a space after it.
const email = z
  .string()
  .trim()
  .pipe(z.email('Enter an email like name@example.com.'));

/** What a sign-up has to be, with what to say beside the field when it isn't. */
const schemaFor = (taken: string[]) =>
  z.object({
    team: z
      .string()
      .trim()
      .min(1, 'Enter a name for your team.')
      .superRefine((team, context) => {
        if (!taken.some(name => name.toLowerCase() === team.toLowerCase()))
          return;
        context.addIssue({
          code: 'custom',
          message: `${team} is already a team. Try another name.`,
        });
      }),
    night: z.enum(['thursday', 'sunday']),
    played: z.enum(['new', 'some', 'lots']),
    captain: z.string().trim().min(1, "Enter the captain's name."),
    captainEmail: email,
    partner: z.string().trim().min(1, "Enter your partner's name."),
    partnerEmail: email,
    phone: z
      .string()
      .refine(
        phone => phone.replace(/\D/g, '').length >= 7,
        'Enter a phone number we can call on a league night.'
      ),
    sub: z.string().trim(),
    captainShirt: z.string(),
    partnerShirt: z.string(),
    rules: z
      .boolean()
      .refine(yes => yes, "Tick this to say you've read the rules."),
    results: z.boolean(),
  });

/**
 * What the list over the form says of each field that needs another look, in
 * the order the form asks.
 */
const TO_FIX = [
  ['team', 'Give your team a name'],
  ['captain', "Enter the captain's name"],
  ['captainEmail', "Check the captain's email"],
  ['partner', "Enter your partner's name"],
  ['partnerEmail', "Check your partner's email"],
  ['phone', "Enter the captain's phone number"],
  ['rules', "Tick the box to say you've read the rules"],
] as const;

const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'];

function SignUpForm({ start, checked }: { start: Entry; checked: boolean }) {
  const id = useId();
  const navigate = useNavigate();
  const saved = signUps.use();
  const schema = useMemo(
    () =>
      schemaFor([...TEAMS.map(team => team.name), ...saved.map(s => s.team)]),
    [saved]
  );
  const form = useForm({
    schema,
    defaultValues: start,
    // The page that opens with things to fix clears each as it's fixed, as a
    // form that has been sent does.
    mode: checked ? 'onChange' : 'onSubmit',
  });
  useEffect(() => {
    if (checked) void form.trigger();
  }, [checked, form]);
  const { errors } = form.formState;
  const [team, chosen, captain, partner] = useWatch({
    control: form.control,
    name: ['team', 'night', 'captain', 'partner'],
  });
  const fields = TO_FIX.filter(([field]) => errors[field]);
  const night = NIGHTS[chosen];
  const spots = SPOTS[chosen];
  const filled = spots.taken + saved.filter(s => s.night === chosen).length;
  const left = Math.max(0, spots.of - filled);
  const first = (name: string, fallback: string) =>
    name.trim().split(' ')[0] || fallback;

  const submit = (entry: Entry) => {
    signUps.set([...saved, entry]);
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
          <Form form={form} onSubmit={submit} aria-label="Sign up a team">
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
                  {fields.map(([field, short]) => (
                    <ListItem key={field}>
                      <Link href={`#${id}-${field}`}>
                        {field === 'team' && team.trim()
                          ? 'Pick another team name'
                          : short}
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
                id={`${id}-team`}
                bind={form.field('team')}
                message="Keep it friendly; it goes on the standings."
              />
              <Radios bind={form.field('night')} label="Which night?">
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
                <FormField
                  name="played"
                  control={form.control}
                  render={({ field: { value, onChange, onBlur, ref } }) => (
                    <SegmentedControl
                      ref={ref}
                      color="primary"
                      aria-labelledby={`${id}-played-label`}
                      value={value}
                      onChange={onChange}
                      onBlur={onBlur}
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
                  )}
                />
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
                    id={`${id}-captain`}
                    bind={form.field('captain')}
                  />
                </Column>
                <Column sizeTablet="half">
                  <Input
                    label="Captain's email"
                    type="email"
                    iconLeftName="envelope"
                    autoComplete="email"
                    id={`${id}-captainEmail`}
                    bind={form.field('captainEmail')}
                  />
                </Column>
                <Column sizeTablet="half">
                  <Input
                    label="Partner's name"
                    iconLeftName="user"
                    autoComplete="off"
                    id={`${id}-partner`}
                    bind={form.field('partner')}
                  />
                </Column>
                <Column sizeTablet="half">
                  <Input
                    label="Partner's email"
                    type="email"
                    iconLeftName="envelope"
                    autoComplete="off"
                    id={`${id}-partnerEmail`}
                    bind={form.field('partnerEmail')}
                  />
                </Column>
                <Column sizeTablet="half">
                  <Input
                    label="Captain's phone"
                    type="tel"
                    iconLeftName="phone"
                    autoComplete="tel"
                    id={`${id}-phone`}
                    bind={form.field('phone')}
                    message="Only for a night we have to call off."
                  />
                </Column>
                <Column sizeTablet="half">
                  <Input
                    label="A sub, if you have one"
                    iconLeftName="user-plus"
                    placeholder="Optional"
                    autoComplete="off"
                    id={`${id}-sub`}
                    bind={form.field('sub')}
                  />
                </Column>
              </Columns>
            </SectionBox>

            <SectionBox title="3. Shirts and the fine print" mb="5">
              <Columns isMultiline mb="4">
                <Column sizeTablet="half">
                  <Select
                    label={`${first(captain, 'The captain')}'s shirt`}
                    iconLeftName="shirt"
                    isFullwidth
                    bind={form.field('captainShirt')}
                  >
                    {SHIRTS.map(size => (
                      <option key={size}>{size}</option>
                    ))}
                  </Select>
                </Column>
                <Column sizeTablet="half">
                  <Select
                    label={`${first(partner, 'Your partner')}'s shirt`}
                    iconLeftName="shirt"
                    isFullwidth
                    bind={form.field('partnerShirt')}
                  >
                    {SHIRTS.map(size => (
                      <option key={size}>{size}</option>
                    ))}
                  </Select>
                </Column>
              </Columns>
              <Block mb="3">
                <Checkbox id={`${id}-rules`} bind={form.field('rules')}>
                  We've read the{' '}
                  {/* In a tab of its own, so the form keeps what's typed. */}
                  <Link as={RouterLink} to="/rules" target="_blank">
                    league rules
                    <Span visibility="sr-only"> (opens in a new tab)</Span>
                  </Link>{' '}
                  and agree to play by them.
                </Checkbox>
              </Block>
              <Checkbox bind={form.field('results')}>
                Send us the results email after each league night.
              </Checkbox>
            </SectionBox>

            <Flex alignItems="center" gap="4" flexWrap="wrap">
              <FormSubmit color="primary" size="medium">
                <Icon name="paper-plane" />
                <span>Send our sign-up</span>
              </FormSubmit>
              <Paragraph textSize="7" textColor="grey">
                Nothing to pay now. $60 on the first night, at the venue.
              </Paragraph>
            </Flex>
          </Form>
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
                  chosen === 'thursday'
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
