import { useState } from 'react';
import {
  Form,
  Link,
  redirect,
  useActionData,
  useLoaderData,
  useNavigation,
  type ActionFunctionArgs,
} from 'react-router';
import {
  Box,
  Button,
  Buttons,
  Checkbox,
  Column,
  Columns,
  Field,
  Flex,
  Icon,
  Input,
  ListItem,
  Paragraph,
  RadioCard,
  Radios,
  Select,
  Span,
  Strong,
  SubTitle,
  TextArea,
  Title,
  ToggleButton,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { authApi, errorMessage } from '../blocks/auth-kit';
import { Faq } from '../blocks/faq';
import { Band, Eyebrow, IconTile } from '../blocks/marketing-kit';
import { saveMeetings } from '../composites/calendar';
import { Cover } from '../composites/Cover';
import { longDay } from '../composites/DateTile';
import { Face } from '../composites/Person';
import {
  CLUB,
  CURRENT,
  GENRES,
  HEARD,
  MEETINGS,
  NEXT,
  type Book,
  type Meeting,
} from '../content';

/** The meetings a newcomer can start with, and the book each is about. */
const FIRST: Record<string, { meeting: Meeting; book: Book; note?: string }> = {
  december: { meeting: MEETINGS.december, book: CURRENT, note: 'Tomorrow' },
  january: { meeting: MEETINGS.january, book: NEXT },
};

/** Where the form's answers wait, in this tab, for the page that follows it. */
const ASKED = 'halfleaf:join';

interface Problems {
  name?: string;
  email?: string;
  first?: string;
  terms?: string;
  /** What the API said, when the form itself was fine. */
  api?: string;
}

export async function joinAction({ request }: ActionFunctionArgs) {
  const form = await request.formData();
  const name = String(form.get('name') ?? '').trim();
  const email = String(form.get('email') ?? '').trim();
  const first = String(form.get('first') ?? '');
  const problems: Problems = {};
  if (!name) problems.name = 'Tell us what to call you.';
  if (!email) problems.email = 'We need an email to send your link to.';
  else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
    problems.email = 'That email is missing the end, like .com.';
  if (!(first in FIRST))
    problems.first = 'Pick one, and you can change it later.';
  if (form.get('terms') !== 'on')
    problems.terms = 'We need your yes to the terms to make an account.';
  if (Object.keys(problems).length) return problems;
  try {
    // The auth kit's sign-up: it emails a code, and the account is made
    // once the code is entered and a way to sign in is chosen.
    await authApi.startSignUp({ name, email, terms: true });
  } catch (error) {
    return { api: errorMessage(error) } satisfies Problems;
  }
  // What else the form asked goes with the sign-up to a real club's API.
  // Here the next page only needs the meeting, so it waits in this tab.
  try {
    sessionStorage.setItem(ASKED, JSON.stringify({ first }));
  } catch {
    // Storage is blocked, so the next page shows the next meeting.
  }
  return redirect('/join/sent');
}

const LABELS: [keyof Problems, string][] = [
  ['name', 'Your name'],
  ['email', 'Your email'],
  ['first', 'Which meeting you’d like to start with'],
  ['terms', 'The terms'],
];

function AskForm() {
  const problems = useActionData<typeof joinAction>() as Problems | undefined;
  const busy = useNavigation().state === 'submitting';
  const [genres, setGenres] = useState<string[]>([]);
  const wrong = LABELS.filter(([key]) => problems?.[key]);
  return (
    <Box>
      <Title as="h2" textSize="4" mb="2">
        Ask to join
      </Title>
      <Paragraph textColor="grey" mb="4">
        Free, and it takes a minute. Delia, our organizer, replies within two
        days.
      </Paragraph>
      {problems?.api && (
        <Box
          role="alert"
          bgColor="danger"
          backgroundColorShade="soft"
          hasShadow={false}
          p="4"
        >
          {problems.api}
        </Box>
      )}
      {wrong.length > 0 && (
        <Box
          role="alert"
          bgColor="danger"
          backgroundColorShade="soft"
          hasShadow={false}
          p="4"
        >
          <Flex gap="3" alignItems="flex-start">
            <Icon name="circle-exclamation" textColor="danger" />
            <div>
              <Strong>
                {wrong.length === 1
                  ? 'One thing needs a look before we can send this.'
                  : `${wrong.length} things need a look before we can send this.`}
              </Strong>
              <UnorderedList ml="5" mt="1">
                {wrong.map(([key, label]) => (
                  <ListItem key={key}>{label}</ListItem>
                ))}
              </UnorderedList>
            </div>
          </Flex>
        </Box>
      )}
      <Form method="post" noValidate>
        <Input
          label="Your name"
          name="name"
          autoComplete="name"
          iconLeftName="user"
          placeholder="First and last name"
          color={problems?.name ? 'danger' : undefined}
          message={problems?.name}
          messageColor="danger"
          aria-invalid={problems?.name ? true : undefined}
        />
        <Input
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          iconLeftName="envelope"
          placeholder="you@example.com"
          color={problems?.email ? 'danger' : undefined}
          message={
            problems?.email ?? 'We send a code here to set up your account.'
          }
          messageColor={problems?.email ? 'danger' : undefined}
          aria-invalid={problems?.email ? true : undefined}
        />
        <Radios
          as="fieldset"
          label="Your first meeting"
          name="first"
          message={problems?.first}
          messageColor="danger"
        >
          {Object.entries(FIRST).map(([id, { meeting, book, note }]) => (
            <RadioCard
              key={id}
              value={id}
              color="primary"
              title={
                <>
                  {longDay(meeting.date)}
                  {note && (
                    <Span textWeight="normal" textColor="grey">
                      {' '}
                      · {note}
                    </Span>
                  )}
                </>
              }
              description={book.title}
            />
          ))}
        </Radios>
        <Field
          label={
            <>
              What do you like to read?{' '}
              <Span textWeight="normal" textColor="grey">
                Optional
              </Span>
            </>
          }
          mt="4"
        >
          <Buttons role="group" aria-label="What do you like to read?">
            {GENRES.map(genre => (
              <ToggleButton
                key={genre}
                size="small"
                isRounded
                color="primary"
                pressed={genres.includes(genre)}
                onPressedChange={pressed =>
                  setGenres(picked =>
                    pressed
                      ? [...picked, genre]
                      : picked.filter(one => one !== genre)
                  )
                }
              >
                {genre}
              </ToggleButton>
            ))}
          </Buttons>
          {genres.map(genre => (
            <input key={genre} type="hidden" name="genres" value={genre} />
          ))}
        </Field>
        <Select label="How did you hear about us?" name="heard" defaultValue="">
          <option value="">Choose one</option>
          {HEARD.map(option => (
            <option key={option}>{option}</option>
          ))}
        </Select>
        <TextArea
          label={
            <>
              Anything that would help you join in?{' '}
              <Span textWeight="normal" textColor="grey">
                Optional
              </Span>
            </>
          }
          name="needs"
          rows={3}
          placeholder="Large print, a seat near the door, a ride home…"
        />
        <Field>
          <Checkbox name="reminders" defaultChecked>
            {' '}
            Email me a reminder the week before each meeting
          </Checkbox>
        </Field>
        <Field>
          <Checkbox
            name="terms"
            aria-invalid={problems?.terms ? true : undefined}
            aria-describedby={problems?.terms ? 'terms-problem' : undefined}
          >
            {' '}
            I agree to the <Link to="/legal/terms">terms of service</Link> and
            the <Link to="/legal/privacy">privacy policy</Link>.
          </Checkbox>
          {problems?.terms && (
            <Paragraph
              id="terms-problem"
              textSize="7"
              textColor="danger"
              colorShade="on-scheme"
            >
              {problems.terms}
            </Paragraph>
          )}
        </Field>
        <Button
          type="submit"
          color="primary"
          size="medium"
          isFullwidth
          isLoading={busy}
        >
          <Icon name="paper-plane" />
          <span>Ask to join</span>
        </Button>
        <Paragraph textSize="7" textColor="grey" textAlign="centered" mt="3">
          No fee, ever. You can leave any time from your account page.
        </Paragraph>
      </Form>
    </Box>
  );
}

const QUOTES = [
  [
    'I came once to see what it was like. That was four years and forty books ago.',
    'Priya Natarajan',
  ],
  [
    'I hadn’t finished a novel since school. The meetings are the reason I finish them now.',
    'Rafael Osei',
  ],
];

/** What a newcomer wants to know, beside the form or the page that follows it. */
function About() {
  return (
    <>
      <UnorderedList mb="5">
        {[
          [
            'book-open',
            'One book a month',
            'Picked by a vote of the members, all sorts of genres.',
          ],
          [
            'calendar-days',
            'The third Thursday',
            '7:00 to 8:30 PM at the library, with tea.',
          ],
          [
            'hand-holding-heart',
            'No fee, ever',
            'The library lends us copies, and the tea is on the host.',
          ],
          [
            'eye-slash',
            'Spoilers flagged',
            'Not finished? Come anyway; we keep the ending for last.',
          ],
        ].map(([icon, title, text]) => (
          <ListItem key={title} mb="4">
            <Flex gap="4" alignItems="center">
              <IconTile name={icon} />
              <div>
                <Title as="h2" textSize="5" mb="1">
                  {title}
                </Title>
                <Paragraph textColor="grey">{text}</Paragraph>
              </div>
            </Flex>
          </ListItem>
        ))}
      </UnorderedList>
      <Columns>
        {QUOTES.map(([text, who]) => (
          <Column key={who}>
            <Box fullHeight mb="0">
              <figure>
                <Icon
                  name="quote-left"
                  textColor="primary"
                  colorShade="on-scheme"
                />
                <blockquote>
                  <Paragraph my="2">{text}</Paragraph>
                </blockquote>
                <figcaption>
                  <Flex alignItems="center" gap="3">
                    <Face name={who} size="32x32" />
                    <Span textSize="7">
                      <Strong display="block">{who.split(' ')[0]}</Strong>
                      Member since {who.startsWith('Priya') ? 2020 : 2023}
                    </Span>
                  </Flex>
                </figcaption>
              </figure>
            </Box>
          </Column>
        ))}
      </Columns>
    </>
  );
}

function Intro() {
  return (
    <>
      <Eyebrow icon="user-plus">Join the club</Eyebrow>
      <Title as="h1" textSize="1" textSizeMobile="2" mt="4">
        Pull up a chair.
      </Title>
      <SubTitle as="p" textSize="5" mt="3" mb="5">
        Anyone who likes books is welcome. Come to a meeting, see if it fits,
        and stay as long as you like.
      </SubTitle>
    </>
  );
}

function Questions() {
  return (
    <Band tone="muted" aria-labelledby="questions">
      <Faq
        head={
          <Title as="h2" id="questions" textSize="3">
            Questions people ask
          </Title>
        }
        questions={[
          {
            question: 'Do I have to finish the book?',
            answer:
              'No. Come anyway. We talk about the first half first and flag spoilers before the ending.',
          },
          {
            question: 'Can I come once before I join?',
            answer:
              'Yes. Pick a meeting in the form and come along; you can decide afterwards.',
          },
          {
            question: 'How do you choose the books?',
            answer:
              'Members nominate one book a quarter and everyone votes. The ballot closes a month ahead.',
          },
          {
            question: 'Is the room accessible?',
            answer:
              'Reading Room B has a step-free entrance, an elevator and a hearing loop. Tell us anything else you need.',
          },
        ]}
      />
    </Band>
  );
}

export function Join() {
  return (
    <>
      <Band>
        <Columns isDesktop gap="6">
          <Column>
            <Intro />
            <About />
          </Column>
          <Column sizeDesktop="5">
            <AskForm />
          </Column>
        </Columns>
      </Band>
      <Questions />
    </>
  );
}

export async function joinSentLoader() {
  let first: string | undefined;
  try {
    const asked = JSON.parse(sessionStorage.getItem(ASKED) ?? '{}') as {
      first?: string;
    };
    if (asked.first && asked.first in FIRST) first = asked.first;
  } catch {
    // Nothing kept, so the page says nothing was sent.
  }
  // The kit answers 404 while no sign-up is under way, so the page asks
  // only after the form was sent from this tab.
  return {
    pending: first ? await authApi.pendingSignUp() : null,
    first: first ?? 'january',
  };
}

function Sent() {
  const { pending, first } = useLoaderData<typeof joinSentLoader>();
  const { meeting, book } = FIRST[first];
  if (!pending) {
    return (
      <Box textAlign="centered">
        <Icon name="envelope-open-text" size="large" textColor="grey" />
        <Title as="h2" textSize="4" mt="2">
          Nothing sent yet
        </Title>
        <Paragraph mb="4">
          Ask to join, and what happens next shows here.
        </Paragraph>
        <Button as={Link} to="/join" color="primary">
          <Icon name="user-plus" />
          <span>Ask to join</span>
        </Button>
      </Box>
    );
  }
  return (
    <Box>
      <Flex flexDirection="column" alignItems="center" textAlign="centered">
        <Icon
          name="check"
          size="large"
          textSize="4"
          radius="rounded"
          bgColor="success"
          backgroundColorShade="soft"
          textColor="success"
          colorShade="on-scheme"
        />
        <Title as="h2" textSize="3" mt="3" mb="2">
          Welcome, {pending.name.split(' ')[0]}!
        </Title>
        <Paragraph mb="5">
          We sent a code to <Strong>{pending.email}</Strong>. Enter it to set up
          your account, and you’re in.
        </Paragraph>
      </Flex>
      <UnorderedList aria-label="What happens next" mb="5">
        <ListItem mb="4">
          <Flex gap="4" alignItems="center">
            <IconTile name="envelope-open-text" />
            <div>
              <Strong>1. Enter the code we sent</Strong>
              <Paragraph textSize="7" textColor="grey">
                It works for ten minutes. Nothing there? Check spam, or send it
                again from the next page.
              </Paragraph>
            </div>
          </Flex>
        </ListItem>
        <ListItem mb="4">
          <Flex gap="4" alignItems="center">
            <Cover book={book} decorative width="3rem" />
            <div>
              <Strong>2. Grab the book</Strong>
              <Paragraph textSize="7" textColor="grey">
                {book.title}. The library holds six copies for us.
              </Paragraph>
            </div>
          </Flex>
        </ListItem>
        <ListItem>
          <Flex gap="4" alignItems="center">
            <IconTile name="calendar-check" />
            <div>
              <Strong>3. See you {longDay(meeting.date)}</Strong>
              <Paragraph textSize="7" textColor="grey">
                7:00 PM, {CLUB.venue}, {CLUB.room}.
              </Paragraph>
            </div>
          </Flex>
        </ListItem>
      </UnorderedList>
      <Buttons isCentered>
        <Button as={Link} to="/sign-up/verify" color="primary">
          <Icon name="key" />
          <span>Enter the code</span>
        </Button>
        <Button
          onClick={() =>
            saveMeetings(`halfleaf-${meeting.id}.ics`, [
              { meeting, title: book.title },
            ])
          }
        >
          <Icon name="calendar-plus" />
          <span>Add to my calendar</span>
        </Button>
      </Buttons>
    </Box>
  );
}

export function JoinSent() {
  return (
    <>
      <Band>
        <Columns isDesktop gap="6">
          <Column>
            <Intro />
            <About />
          </Column>
          <Column sizeDesktop="5">
            <Sent />
          </Column>
        </Columns>
      </Band>
      <Questions />
    </>
  );
}
