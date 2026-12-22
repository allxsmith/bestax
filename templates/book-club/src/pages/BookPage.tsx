import { useState } from 'react';
import {
  Link,
  useLoaderData,
  useSearchParams,
  type LoaderFunctionArgs,
} from 'react-router';
import {
  Box,
  Breadcrumb,
  Button,
  Buttons,
  Checkbox,
  Column,
  Columns,
  CopyButton,
  DescriptionList,
  Flex,
  Icon,
  IconText,
  Input,
  ListItem,
  OrderedList,
  Paragraph,
  Progress,
  Rate,
  Select,
  Slider,
  Span,
  Strong,
  SubTitle,
  Switch,
  Tabs,
  Tag,
  Tags,
  TextArea,
  Title,
  ToggleButton,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { Band, SoftTag } from '../blocks/marketing-kit';
import { useMember, type OwnNote } from '../club';
import { Cover } from '../composites/Cover';
import { DateTile } from '../composites/DateTile';
import { Face, memberNamed, shortName, useNameOf } from '../composites/Person';
import { RsvpButton, useFinished, useSignInPath } from '../composites/Rsvp';
import { Stars } from '../composites/Stars';
import {
  BOOKS,
  CANDIDATES,
  CLUB,
  CURRENT,
  EARLY_RATINGS,
  MEETINGS,
  NEXT,
  NOTES,
  QUESTIONS,
  type Book,
  type Note,
} from '../content';

export function bookLoader({ params }: LoaderFunctionArgs) {
  const book = Object.values(BOOKS).find(one => one.slug === params.slug);
  if (!book) throw new Response('The club has no book there.', { status: 404 });
  return book;
}

/** The early ratings of the month's read, the signed-in member's counted in. */
function useRatings() {
  const { state } = useMember();
  const counts = { ...EARLY_RATINGS };
  if (state.finished && state.rating) counts[state.rating] += 1;
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  const stars = Object.entries(counts).reduce(
    (sum, [star, count]) => sum + Number(star) * count,
    0
  );
  return { counts, total, average: total ? stars / total : 0 };
}

function EarlyRatings() {
  const { counts, total, average } = useRatings();
  return (
    <Box mb="0">
      <Title as="h2" textSize="6" mb="3">
        Early ratings
      </Title>
      <Flex alignItems="center" gap="3" mb="3">
        <Title as="p" textSize="2" mb="0" flexShrink="0">
          {average.toFixed(1)}
        </Title>
        <div>
          <Stars value={average} />
          <Paragraph textSize="7" textColor="grey">
            from {total} members who finished
          </Paragraph>
        </div>
      </Flex>
      <UnorderedList aria-label="Ratings by stars">
        {[5, 4, 3, 2, 1].map(star => (
          <ListItem key={star}>
            <Flex alignItems="center" gap="2" textSize="7">
              <Span aria-hidden>{star}</Span>
              <Icon name="star" size="small" textColor="warning" />
              <Progress
                color="warning"
                size="small"
                value={counts[star]}
                max={Math.max(total, 1)}
                aria-label={`${star} stars: ${counts[star]} of ${total}`}
                mb="0"
              />
              <Span aria-hidden>{counts[star]}</Span>
            </Flex>
          </ListItem>
        ))}
      </UnorderedList>
      <Paragraph textSize="7" textColor="grey" mt="3">
        Members rate a book once they’ve finished it. Ratings stay open until
        the meeting after next.
      </Paragraph>
    </Box>
  );
}

/** What the page says a book is to the club: this month's, next month's, on the ballot, or read. */
function roleOf(book: Book) {
  if (book === CURRENT) return 'current';
  if (book === NEXT) return 'next';
  if (CANDIDATES.includes(book)) return 'candidate';
  return 'past';
}

/** The member's own actions on the month's read: finishing it, rating it, sharing it. */
function Actions() {
  const { state, change, signedIn } = useMember();
  const signIn = useSignInPath();
  return (
    <>
      <Buttons mt="5" mb="0">
        {!signedIn ? (
          <Button as={Link} to={signIn} color="primary">
            <Icon name="right-to-bracket" />
            <span>Sign in to track your reading</span>
          </Button>
        ) : (
          <ToggleButton
            color="primary"
            pressed={state.finished}
            onPressedChange={finished =>
              change(member => ({
                ...member,
                finished,
                page: finished ? CURRENT.pages : member.page,
                rating: finished ? member.rating : undefined,
              }))
            }
          >
            <Icon name="check" />
            <span>I’ve finished it</span>
          </ToggleButton>
        )}
        <CopyButton
          value={window.location.href}
          labels={{ copy: 'Copy a link to this book', copied: 'Link copied' }}
        />
      </Buttons>
      {signedIn && state.finished && (
        <Rate
          label="Your rating"
          color="warning"
          value={state.rating ?? 0}
          onChange={rating => change(member => ({ ...member, rating }))}
          mt="4"
        />
      )}
    </>
  );
}

function Head({ book }: { book: Book }) {
  const role = roleOf(book);
  const nameOf = useNameOf();
  const nominator = memberNamed(book.nominatedBy ?? '');
  const facts: [string, string][] = [
    ['Pages', String(book.pages)],
    ['Published', String(book.year)],
  ];
  if (book.nominatedBy)
    facts.push([
      'Nominated by',
      shortName(nameOf(nominator, book.nominatedBy)),
    ]);
  if (role === 'current') facts.push(['Meeting', 'Dec 17']);
  if (role === 'next') facts.push(['Meeting', 'Jan 21']);
  if (book.read) facts.push(['Read', book.read]);
  return (
    <Band tone="muted">
      <Breadcrumb size="small">
        <li>
          <Link to="/">
            <Icon name="house" size="small" />
            <span>Home</span>
          </Link>
        </li>
        <li>
          {role === 'past' ? (
            <Link to="/books">Past picks</Link>
          ) : role === 'candidate' ? (
            <Link to="/vote">Vote</Link>
          ) : (
            <Link to="/schedule">Schedule</Link>
          )}
        </li>
        <li className="is-active">
          <a aria-current="page" href="#main">
            {book.title}
          </a>
        </li>
      </Breadcrumb>
      <Columns gap="6" mb="0">
        <Column sizeTablet="one-third" sizeDesktop="one-quarter">
          <Cover book={book} />
        </Column>
        <Column>
          <Tags mb="3">
            {role === 'current' && (
              <SoftTag icon="book-open">December’s read</SoftTag>
            )}
            {role === 'next' && (
              <SoftTag icon="calendar">January’s read</SoftTag>
            )}
            {role === 'candidate' && (
              <SoftTag color="success" icon="square-check">
                On February’s ballot
              </SoftTag>
            )}
            <Tag>{book.genre}</Tag>
          </Tags>
          <Title as="h1" textSize="2" textSizeMobile="3" mb="2">
            {book.title}
          </Title>
          <SubTitle as="p" textSize="5" mb="4">
            by <Strong>{book.author}</Strong>
          </SubTitle>
          <Paragraph>{book.blurb}</Paragraph>
          <DescriptionList
            orientation="horizontal"
            orientationMobile="vertical"
            mt="5"
          >
            {facts.map(([label, value]) => (
              <DescriptionList.Item key={label} label={label} value={value} />
            ))}
          </DescriptionList>
          {role === 'current' && <Actions />}
          {role === 'candidate' && (
            <Button as={Link} to="/vote" color="primary" mt="5">
              <Icon name="square-check" />
              <span>Vote on February’s book</span>
            </Button>
          )}
          {role === 'next' && (
            <Buttons mt="5">
              <RsvpButton meeting={MEETINGS.january} label="I’ll be there" />
              <Button as={Link} to="/schedule">
                <Icon name="calendar-days" />
                <span>The schedule</span>
              </Button>
            </Buttons>
          )}
        </Column>
        {role === 'current' && (
          <Column sizeDesktop="one-quarter">
            <EarlyRatings />
          </Column>
        )}
        {role === 'past' && (
          <Column sizeDesktop="one-quarter">
            <Box mb="0">
              <Title as="h2" textSize="6" mb="3">
                What the club thought
              </Title>
              <Flex alignItems="center" gap="3">
                <Title as="p" textSize="2" mb="0">
                  {book.rating?.toFixed(1)}
                </Title>
                <Stars value={book.rating ?? 0} />
              </Flex>
              <Paragraph textSize="7" textColor="grey" mt="3">
                Rated by the members who finished it, with {book.notes} notes
                left for the meeting in {book.read}.
              </Paragraph>
            </Box>
          </Column>
        )}
      </Columns>
    </Band>
  );
}

/** Where the reader is in the book: what's past it stays hidden while they ask it to. */
function Place() {
  const { state, change, signedIn } = useMember();
  const signIn = useSignInPath();
  return (
    <Box>
      <Title as="h2" textSize="5" mb="2">
        Where you are
      </Title>
      <Paragraph textSize="7" textColor="grey" mb="4">
        We hide notes and questions past your page.
      </Paragraph>
      {signedIn ? (
        <>
          <Slider
            label={
              <>
                Page {state.page}{' '}
                <Span textWeight="normal" textColor="grey">
                  of {CURRENT.pages}
                </Span>
              </>
            }
            ariaLabel="The page you’re on"
            min={1}
            max={CURRENT.pages}
            value={state.page}
            onChange={page =>
              change(member => ({
                ...member,
                page,
                finished: member.finished && page === CURRENT.pages,
              }))
            }
            color="primary"
          />
          <Switch
            color="primary"
            checked={state.hideSpoilers}
            onChange={event =>
              change(member => ({
                ...member,
                hideSpoilers: event.target.checked,
              }))
            }
          >
            Hide spoilers
          </Switch>
        </>
      ) : (
        <Button as={Link} to={signIn} size="small">
          <Icon name="right-to-bracket" />
          <span>Sign in to set your page</span>
        </Button>
      )}
    </Box>
  );
}

function Questions() {
  const { state, signedIn } = useMember();
  const [shown, setShown] = useState<string[]>([]);
  return (
    <>
      {QUESTIONS.map((part, place) => {
        // The numbering runs on from one part to the next.
        const first = QUESTIONS.slice(0, place).reduce(
          (sum, before) => sum + before.items.length,
          1
        );
        const past = signedIn ? state.page < part.from : Boolean(part.spoiler);
        const hidden =
          past &&
          (!signedIn || state.hideSpoilers) &&
          !shown.includes(part.part);
        return (
          <section key={part.part} aria-label={part.part}>
            <Box mb="4">
              <Flex
                justifyContent="space-between"
                alignItems="center"
                flexWrap="wrap"
                gap="2"
                mb="4"
              >
                <Title as="h3" textSize="5" mb="0">
                  {part.part}
                </Title>
                <Tags mb="0">
                  <Tag>{part.range}</Tag>
                  {part.spoiler && (
                    <Tag color="warning" isLight>
                      <Icon name="eye-slash" size="small" />
                      <span>Spoilers</span>
                    </Tag>
                  )}
                </Tags>
              </Flex>
              {hidden ? (
                <Flex
                  flexDirection="column"
                  alignItems="center"
                  textAlign="centered"
                  gap="2"
                  py="4"
                >
                  <Icon name="eye-slash" size="large" textColor="grey" />
                  <Strong>Hidden until you reach page {part.from}</Strong>
                  <Paragraph textSize="7" textColor="grey">
                    {part.spoiler
                      ? 'These questions give away the ending.'
                      : 'These questions are about a part you haven’t read yet.'}{' '}
                    {signedIn &&
                      `You told us you’re on page ${state.page}, so we’ve tucked them away.`}
                  </Paragraph>
                  <Button
                    size="small"
                    onClick={() => setShown(parts => [...parts, part.part])}
                  >
                    <Icon name="eye" />
                    <span>Show them anyway</span>
                  </Button>
                </Flex>
              ) : (
                <OrderedList start={first} ml="5">
                  {part.items.map(question => (
                    <ListItem key={question} mb="3">
                      {question}
                    </ListItem>
                  ))}
                </OrderedList>
              )}
            </Box>
          </section>
        );
      })}
      <Flex alignItems="center" gap="2" flexWrap="wrap" textSize="7">
        <Span textColor="grey">
          Questions by {shortName(MEETINGS.december.host)} for our meeting on
          December 17.
        </Span>
        <Button size="small" color="ghost" onClick={() => window.print()}>
          <Icon name="print" />
          <span>Print them</span>
        </Button>
      </Flex>
    </>
  );
}

/** A note as the list shows it: a member's from the club's, or the signed-in member's own. */
interface ShownNote extends Omit<Note, 'spoiler'> {
  spoiler?: string;
  own?: OwnNote;
}

/** When a member's own note was posted: just now, or its day. */
function posted(at: number) {
  return Date.now() - at < 3_600_000
    ? 'Just now'
    : new Date(at).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
      });
}

function NoteCard({ note }: { note: ShownNote }) {
  const { state, change, name } = useMember();
  const nameOf = useNameOf();
  const [open, setOpen] = useState(false);
  const mine = Boolean(note.own) || Boolean(note.you);
  const who = note.own ? name : nameOf(memberNamed(note.who), note.who);
  const past = Boolean(note.spoiler) || (note.page ?? 0) > state.page;
  const covered = past && state.hideSpoilers && !mine && !open;
  const agreed = state.agreed.includes(note.id);
  return (
    <article aria-label={`A note from ${shortName(who)}`}>
      <Box mb="3">
        <Flex gap="3" alignItems="flex-start">
          <Face name={note.own ? who : note.who} />
          <Flex flexDirection="column" flexGrow="1" gap="2">
            <Flex alignItems="center" gap="2" flexWrap="wrap">
              <Strong>{shortName(who)}</Strong>
              {mine && <SoftTag isRounded>You</SoftTag>}
              {note.page !== undefined && (
                <Tag>
                  <Icon name="bookmark" size="small" />
                  <span>Page {note.page}</span>
                </Tag>
              )}
              {note.spoiler && (
                <Tag color="warning" isLight>
                  <Icon name="eye-slash" size="small" />
                  <span>Spoiler: {note.spoiler}</span>
                </Tag>
              )}
              <Span textSize="7" textColor="grey" ml="auto">
                {note.when}
              </Span>
            </Flex>
            {covered ? (
              <Flex alignItems="center" gap="3" flexWrap="wrap">
                <Span textColor="grey">
                  {note.spoiler
                    ? 'Hidden: this note gives something away.'
                    : 'Hidden: this note is past your page.'}
                </Span>
                <Button size="small" onClick={() => setOpen(true)}>
                  <Icon name="eye" />
                  <span>Show spoiler</span>
                </Button>
              </Flex>
            ) : (
              <Paragraph>{note.text}</Paragraph>
            )}
            <Flex gap="2" alignItems="center" flexWrap="wrap">
              {mine ? (
                <Span textSize="7" textColor="grey">
                  <Icon name="thumbs-up" size="small" /> {note.agrees} agree
                </Span>
              ) : (
                <ToggleButton
                  size="small"
                  color="primary"
                  pressed={agreed}
                  onPressedChange={pressed =>
                    change(member => ({
                      ...member,
                      agreed: pressed
                        ? [...member.agreed, note.id]
                        : member.agreed.filter(id => id !== note.id),
                    }))
                  }
                >
                  <Icon name="thumbs-up" />
                  <span>Agree · {note.agrees + (agreed ? 1 : 0)}</span>
                </ToggleButton>
              )}
              {Boolean(note.replies) && (
                <Span textSize="7" textColor="grey">
                  <Icon name="reply" size="small" /> {note.replies}{' '}
                  {note.replies === 1 ? 'reply' : 'replies'}
                </Span>
              )}
              {note.own && (
                <Button
                  size="small"
                  color="ghost"
                  ml="auto"
                  onClick={() =>
                    change(member => ({
                      ...member,
                      notes: member.notes.filter(own => own.id !== note.id),
                    }))
                  }
                >
                  <Icon name="trash" />
                  <span>Delete</span>
                </Button>
              )}
            </Flex>
          </Flex>
        </Flex>
      </Box>
    </article>
  );
}

function Composer() {
  const { state, change, name } = useMember();
  const [text, setText] = useState('');
  // The page on the slider, until the member types another.
  const [typed, setTyped] = useState<string>();
  const page = typed ?? String(state.page);
  const [spoiler, setSpoiler] = useState(false);
  const words = text.trim();
  return (
    <form
      aria-label="Add a note"
      onSubmit={event => {
        event.preventDefault();
        if (!words) return;
        const at = Math.round(Number(page));
        const note: OwnNote = {
          id: `own-${Date.now()}`,
          text: words,
          page: at >= 1 && at <= CURRENT.pages ? at : undefined,
          spoiler,
          at: Date.now(),
        };
        change(member => ({ ...member, notes: [note, ...member.notes] }));
        setText('');
        setTyped(undefined);
        setSpoiler(false);
      }}
    >
      <Box mb="4">
        <Flex gap="3" alignItems="flex-start">
          <Face name={name} />
          <Flex flexDirection="column" flexGrow="1">
            <TextArea
              aria-label="Your note"
              rows={3}
              placeholder="Add a note for the group: a line you loved, a question, a hunch…"
              value={text}
              onChange={event => setText(event.target.value)}
            />
            <Flex alignItems="center" gap="4" flexWrap="wrap">
              <Input
                type="number"
                aria-label="Page"
                placeholder="Page"
                iconLeftName="bookmark"
                min={1}
                max={CURRENT.pages}
                value={page}
                onChange={event => setTyped(event.target.value)}
                fieldClassName="mb-0"
              />
              <Checkbox
                checked={spoiler}
                onChange={event => setSpoiler(event.target.checked)}
              >
                {' '}
                Has spoilers
              </Checkbox>
              <Button
                type="submit"
                color="primary"
                size="small"
                ml="auto"
                disabled={!words}
              >
                <Icon name="paper-plane" />
                <span>Post note</span>
              </Button>
            </Flex>
          </Flex>
        </Flex>
      </Box>
    </form>
  );
}

function Notes() {
  const { state, signedIn } = useMember();
  const signIn = useSignInPath();
  const [show, setShow] = useState('mine');
  if (!signedIn) {
    return (
      <Box textAlign="centered">
        <Icon name="lock" size="large" textColor="grey" />
        <Title as="h3" textSize="5" mt="2">
          Notes are for members
        </Title>
        <Paragraph mb="4">
          Members leave notes for each other as they read. Sign in to read them
          and add your own.
        </Paragraph>
        <Buttons isCentered>
          <Button as={Link} to={signIn} color="primary">
            <Icon name="right-to-bracket" />
            <span>Sign in</span>
          </Button>
          <Button as={Link} to="/join">
            <Icon name="user-plus" />
            <span>Join the club</span>
          </Button>
        </Buttons>
      </Box>
    );
  }
  const all: ShownNote[] = [
    ...state.notes.map(own => ({
      id: own.id,
      who: '',
      when: posted(own.at),
      text: own.text,
      page: own.page,
      agrees: 0,
      spoiler: own.spoiler ? 'marked by you' : undefined,
      own,
    })),
    ...NOTES,
  ];
  const listed =
    show === 'mine'
      ? all.filter(
          note => note.own || note.you || (note.page ?? 0) <= state.page
        )
      : all;
  return (
    <>
      <Composer />
      <Flex
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap="3"
        mb="3"
      >
        <Span textSize="7" textColor="grey" role="status">
          {listed.length} {listed.length === 1 ? 'note' : 'notes'}, newest first
        </Span>
        <Select
          aria-label="Show"
          controlSize="small"
          value={show}
          onChange={event => setShow(event.target.value)}
          fieldClassName="mb-0"
        >
          <option value="mine">Up to my page</option>
          <option value="all">All notes</option>
        </Select>
      </Flex>
      {listed.map(note => (
        <NoteCard key={note.id} note={note} />
      ))}
    </>
  );
}

function Author({ book }: { book: Book }) {
  return (
    <Box>
      <Title as="h3" textSize="5">
        {book.author}
      </Title>
      <Paragraph mb="3">
        Ottilie Marsh grew up in a river valley and worked as a land surveyor
        for eleven years before she wrote her first novel. {book.title} is her
        third, and the first she set in a place like the one she comes from.
      </Paragraph>
      <Paragraph>
        She walks every route her characters do before she writes it, and says
        the book took four winters and two pairs of boots.
      </Paragraph>
    </Box>
  );
}

function Aside() {
  return (
    <>
      <Place />
      <Box>
        <Flex gap="4" alignItems="center" mb="4">
          <DateTile date={MEETINGS.december.date} />
          <div>
            <Paragraph textSize="7" textColor="grey">
              Next meeting · Tomorrow
            </Paragraph>
            <Title as="p" textSize="5" mb="0">
              7:00 PM
            </Title>
            <Paragraph textSize="7">
              {CLUB.venue}, {CLUB.room}
            </Paragraph>
          </div>
        </Flex>
        <RsvpButton meeting={MEETINGS.december} size="small" />
      </Box>
      <Box>
        <Title as="h2" textSize="5">
          Get a copy
        </Title>
        <Flex flexDirection="column" gap="1" textSize="7">
          {[
            [
              'building-columns',
              '6 copies on the club shelf at the library desk',
            ],
            ['glasses', '1 large print copy'],
            ['headphones', 'Audiobook through the library app'],
            ['arrows-rotate', 'Maren lends her copy after the meeting'],
          ].map(([icon, text]) => (
            <IconText key={text}>
              <Icon name={icon} textColor="grey" />
              <span>{text}</span>
            </IconText>
          ))}
        </Flex>
      </Box>
    </>
  );
}

const TABS = ['questions', 'notes', 'author'];

function Discussion({ book }: { book: Book }) {
  const { state, signedIn } = useMember();
  const [search, setSearch] = useSearchParams();
  const tab = Math.max(0, TABS.indexOf(search.get('tab') ?? ''));
  const questions = QUESTIONS.reduce((sum, part) => sum + part.items.length, 0);
  const notes = NOTES.length + state.notes.length;
  return (
    <Band>
      <Columns isDesktop gap="6">
        <Column>
          <Tabs
            value={tab}
            onChange={index =>
              setSearch(index ? { tab: TABS[index] } : {}, {
                replace: true,
                preventScrollReset: true,
              })
            }
          >
            <Tabs.List>
              <Tabs.Tab index={0}>
                <Icon name="comments" size="small" />
                <span>Discussion questions ({questions})</span>
              </Tabs.Tab>
              <Tabs.Tab index={1}>
                <Icon name="note-sticky" size="small" />
                <span>Member notes{signedIn ? ` (${notes})` : ''}</span>
              </Tabs.Tab>
              <Tabs.Tab index={2}>
                <Icon name="feather" size="small" />
                <span>About the author</span>
              </Tabs.Tab>
            </Tabs.List>
            <Tabs.Content>
              <Tabs.Content.Item index={0}>
                <Questions />
              </Tabs.Content.Item>
              <Tabs.Content.Item index={1}>
                <Notes />
              </Tabs.Content.Item>
              <Tabs.Content.Item index={2}>
                <Author book={book} />
              </Tabs.Content.Item>
            </Tabs.Content>
          </Tabs>
        </Column>
        <Column sizeDesktop="4">
          <Aside />
        </Column>
      </Columns>
    </Band>
  );
}

/** What the page says under a book that isn't this month's. */
function Elsewhere({ book }: { book: Book }) {
  const role = roleOf(book);
  const finished = useFinished();
  return (
    <Band>
      <Box bgColor="primary" backgroundColorShade="soft" hasShadow={false}>
        <Flex gap="3" alignItems="flex-start">
          <Icon name="comments" textColor="primary" colorShade="on-scheme" />
          <div>
            <Strong>
              {role === 'past'
                ? 'We’ve talked this one through'
                : 'Questions and notes open when we start it'}
            </Strong>
            <Paragraph mt="1">
              {role === 'past' ? (
                <>
                  Its questions and notes left the site after the meeting. This
                  month we’re on{' '}
                  <Link to={`/books/${CURRENT.slug}`}>{CURRENT.title}</Link>,
                  and {finished} members have finished it.
                </>
              ) : (
                <>
                  A book gets its discussion questions and its member notes the
                  month we read it. This month we’re on{' '}
                  <Link to={`/books/${CURRENT.slug}`}>{CURRENT.title}</Link>.
                </>
              )}
            </Paragraph>
          </div>
        </Flex>
      </Box>
    </Band>
  );
}

export function BookPage() {
  const book = useLoaderData<typeof bookLoader>();
  return (
    <>
      <Head book={book} />
      {book === CURRENT ? (
        <Discussion book={book} />
      ) : (
        <Elsewhere book={book} />
      )}
    </>
  );
}
