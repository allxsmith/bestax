import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Card,
  Column,
  Columns,
  Flex,
  Icon,
  IconButton,
  IconText,
  Paragraph,
  Progress,
  Span,
  Strong,
  SubTitle,
  Tag,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import { CallToAction } from '../blocks/call-to-action';
import { SplitHero } from '../blocks/hero';
import { Band, Eyebrow, SectionHead, SoftTag } from '../blocks/marketing-kit';
import { Steps } from '../blocks/steps';
import { ReadingNook } from '../scenes/reading-nook';
import { useMember } from '../club';
import { saveMeetings } from '../composites/calendar';
import { Cover } from '../composites/Cover';
import { DateTile, dayParts } from '../composites/DateTile';
import { shortName } from '../composites/Person';
import {
  GoingLine,
  RsvpButton,
  useFinished,
  useGoing,
} from '../composites/Rsvp';
import { Stars } from '../composites/Stars';
import {
  CANDIDATES,
  CLUB,
  CURRENT,
  MEETINGS,
  NEXT,
  NOTES,
  PAST,
  VOTES,
} from '../content';

const bookPath = (slug: string) => `/books/${slug}`;

function Hero() {
  const { signedIn } = useMember();
  return (
    <SplitHero
      eyebrow={
        <Eyebrow icon="mug-hot">A neighborhood book club since 2019</Eyebrow>
      }
      title="One book a month, and a good long talk about it."
      text={`We’re ${CLUB.members} readers who meet on the third Thursday of every month to talk about the book, swap notes and disagree kindly. New faces are always welcome, finished book or not.`}
      actions={
        <>
          {signedIn ? (
            <Button as={Link} to="/vote" color="primary" size="medium">
              <Icon name="square-check" />
              <span>Vote for February</span>
            </Button>
          ) : (
            <Button as={Link} to="/join" color="primary" size="medium">
              <Icon name="user-plus" />
              <span>Join the club</span>
            </Button>
          )}
          <Button as={Link} to={bookPath(CURRENT.slug)} size="medium">
            <Icon name="book-open" />
            <span>This month’s read</span>
          </Button>
        </>
      }
      footnote={
        <Flex flexWrap="wrap" columnGap="5" rowGap="2" textColor="grey">
          <IconText
            iconProps={{ name: 'users' }}
            display="inline-flex"
            flexWrap="nowrap"
          >
            {CLUB.members} members
          </IconText>
          <IconText
            iconProps={{ name: 'book' }}
            display="inline-flex"
            flexWrap="nowrap"
          >
            {CLUB.booksRead} books read together
          </IconText>
          <IconText
            iconProps={{ name: 'location-dot' }}
            display="inline-flex"
            flexWrap="nowrap"
          >
            {CLUB.venue}
          </IconText>
        </Flex>
      }
      art={
        <Block radius="large" overflow="hidden">
          <ReadingNook palette="night" />
        </Block>
      }
    />
  );
}

function ThisMonth() {
  const { state, change, signedIn } = useMember();
  const finished = useFinished();
  const meeting = MEETINGS.december;
  const { answer } = useGoing(meeting);
  const { weekday, month, day } = dayParts(meeting.date);
  const notes = NOTES.length + state.notes.length;
  const share = Math.round((finished / CLUB.members) * 100);
  return (
    <Band tone="muted" aria-labelledby="this-month">
      <Columns isDesktop gap="5">
        <Column>
          <Card fullHeight>
            <Card.Content>
              <Columns isMobile={false} gap="5">
                <Column sizeTablet="one-third">
                  <Link to={bookPath(CURRENT.slug)}>
                    <Cover book={CURRENT} />
                  </Link>
                </Column>
                <Column>
                  <Tags mb="3">
                    <SoftTag icon="book-open">December’s read</SoftTag>
                    <Tag>{CURRENT.genre}</Tag>
                  </Tags>
                  <Title as="h2" id="this-month" textSize="3" mb="2">
                    <Link to={bookPath(CURRENT.slug)}>{CURRENT.title}</Link>
                  </Title>
                  <SubTitle as="p" textSize="6" mb="4">
                    by <Strong>{CURRENT.author}</Strong>
                  </SubTitle>
                  <Paragraph>{CURRENT.blurb}</Paragraph>
                  <Flex
                    flexWrap="wrap"
                    columnGap="5"
                    rowGap="2"
                    my="4"
                    textSize="7"
                    textColor="grey"
                  >
                    <IconText
                      iconProps={{ name: 'file-lines' }}
                      display="inline-flex"
                      flexWrap="nowrap"
                    >
                      {CURRENT.pages} pages
                    </IconText>
                    <IconText
                      iconProps={{ name: 'hand-point-up' }}
                      display="inline-flex"
                      flexWrap="nowrap"
                    >
                      Picked by vote, nominated by{' '}
                      {shortName(CURRENT.nominatedBy ?? '')}
                    </IconText>
                    <IconText
                      iconProps={{ name: 'building-columns' }}
                      display="inline-flex"
                      flexWrap="nowrap"
                    >
                      6 copies at the library
                    </IconText>
                  </Flex>
                  <Flex justifyContent="space-between" textSize="7" mb="1">
                    <span id="finished-count">
                      {finished} of {CLUB.members} members have finished
                    </span>
                    <Strong>{share}%</Strong>
                  </Flex>
                  <Progress
                    color="success"
                    size="small"
                    value={finished}
                    max={CLUB.members}
                    aria-labelledby="finished-count"
                  />
                  <Buttons mt="4">
                    <Button
                      as={Link}
                      to={bookPath(CURRENT.slug)}
                      color="primary"
                    >
                      <Icon name="comments" />
                      <span>Discussion questions</span>
                    </Button>
                    <Button
                      as={Link}
                      to={`${bookPath(CURRENT.slug)}?tab=notes`}
                    >
                      <Icon name="note-sticky" />
                      <span>Member notes ({notes})</span>
                    </Button>
                    {signedIn && !state.finished && (
                      <Button
                        onClick={() =>
                          change(member => ({
                            ...member,
                            finished: true,
                            page: CURRENT.pages,
                          }))
                        }
                      >
                        <Icon name="check" />
                        <span>I’ve finished it</span>
                      </Button>
                    )}
                  </Buttons>
                </Column>
              </Columns>
            </Card.Content>
          </Card>
        </Column>
        <Column sizeDesktop="4">
          <Box fullHeight mb="0">
            <Flex justifyContent="space-between" alignItems="center" mb="4">
              <Title as="h2" textSize="5" mb="0">
                Next meeting
              </Title>
              <SoftTag color="success" icon="circle-dot" isRounded>
                Tomorrow
              </SoftTag>
            </Flex>
            <Flex gap="4" alignItems="center" mb="4">
              <DateTile date={meeting.date} />
              <div>
                <Paragraph textSize="7" textColor="grey">
                  {weekday}
                </Paragraph>
                <Title as="p" textSize="4" mb="1">
                  {month} {day}
                </Title>
                <Paragraph textSize="7">
                  7:00 to 8:30 PM, doors at 6:45 PM
                </Paragraph>
              </div>
            </Flex>
            <Flex flexDirection="column" gap="2" textSize="7" mb="4">
              <IconText
                iconProps={{ name: 'location-dot', textColor: 'grey' }}
                display="inline-flex"
                flexWrap="nowrap"
              >
                <Strong>{CLUB.venue}</Strong>, {CLUB.room}, {CLUB.floor}
              </IconText>
              <IconText
                iconProps={{ name: 'user', textColor: 'grey' }}
                display="inline-flex"
                flexWrap="nowrap"
              >
                Hosted by {shortName(meeting.host)}, with tea and something
                sweet
              </IconText>
              <IconText
                iconProps={{ name: 'universal-access', textColor: 'grey' }}
                display="inline-flex"
                flexWrap="nowrap"
              >
                Step-free entrance and a hearing loop
              </IconText>
            </Flex>
            <GoingLine meeting={meeting} />
            <Flex gap="2" mt="4" alignItems="center">
              <RsvpButton meeting={meeting} />
              <IconButton
                aria-label="Add to my calendar"
                icon={<Icon name="calendar-plus" />}
                onClick={() =>
                  saveMeetings('halfleaf-december.ics', [
                    { meeting, title: CURRENT.title },
                  ])
                }
              />
            </Flex>
            {answer === 'going' && (
              <Paragraph textSize="7" textColor="grey" mt="3">
                You said you’re going. Change it any time.
              </Paragraph>
            )}
          </Box>
        </Column>
      </Columns>
    </Band>
  );
}

function ComingUp() {
  return (
    <Band aria-labelledby="coming-up">
      <Flex
        justifyContent="space-between"
        alignItems="flex-end"
        flexWrap="wrap"
        gap="3"
        mb="5"
      >
        <div>
          <Eyebrow icon="calendar-days">Coming up</Eyebrow>
          <Title as="h2" id="coming-up" textSize="3" mt="3" mb="0">
            The next few months
          </Title>
        </div>
        <Button as={Link} to="/schedule" color="ghost">
          <span>The full schedule</span>
          <Icon name="arrow-right" />
        </Button>
      </Flex>
      <Columns>
        <Column>
          <Box fullHeight mb="0">
            <Flex gap="4">
              <Cover book={NEXT} decorative width="5rem" />
              <div>
                <Paragraph textSize="7" textColor="grey">
                  Thursday, January 21
                </Paragraph>
                <Title as="h3" textSize="5" mb="1">
                  <Link to={bookPath(NEXT.slug)}>{NEXT.title}</Link>
                </Title>
                <Paragraph textSize="7" mb="2">
                  by {NEXT.author}
                </Paragraph>
                <Tag>{NEXT.genre}</Tag>
              </div>
            </Flex>
          </Box>
        </Column>
        <Column>
          <Box fullHeight mb="0">
            <Flex gap="2" mb="3">
              {CANDIDATES.map(book => (
                <Cover key={book.slug} book={book} decorative width="3rem" />
              ))}
            </Flex>
            <Paragraph textSize="7" textColor="grey">
              Thursday, February 18
            </Paragraph>
            <Title as="h3" textSize="5" mb="1">
              <Link to="/vote">Your pick: four books on the ballot</Link>
            </Title>
            <Paragraph textSize="7" mb="2">
              Voting closes Sunday, December 20.
            </Paragraph>
            <SoftTag color="success" icon="square-check">
              Voting open
            </SoftTag>
          </Box>
        </Column>
        <Column>
          <Box fullHeight mb="0">
            <Icon
              name="hourglass-half"
              size="large"
              textSize="4"
              textColor="grey"
              mb="3"
            />
            <Paragraph textSize="7" textColor="grey">
              Thursday, March 18
            </Paragraph>
            <Title as="h3" textSize="5" mb="1">
              Nominations open in January
            </Title>
            <Paragraph textSize="7" mb="2">
              Every member can put one book forward each quarter.
            </Paragraph>
            <Tag>
              <Icon name="hourglass-half" size="small" />
              <span>Not picked yet</span>
            </Tag>
          </Box>
        </Column>
      </Columns>
    </Band>
  );
}

function VoteBand() {
  const { state } = useMember();
  const voted =
    Object.values(VOTES).reduce((sum, votes) => sum + votes, 0) +
    (state.vote ? 1 : 0);
  return (
    <CallToAction
      icon="square-check"
      titleId="help-pick"
      title="Help pick February’s book"
      text={`Four nominations are on the ballot, and ${voted} of ${CLUB.members} members have voted. Voting closes Sunday.`}
      actions={
        <Button as={Link} to="/vote" color="white" size="medium">
          <Icon name="square-check" />
          <span>{state.vote ? 'See the results' : 'Cast your vote'}</span>
        </Button>
      }
    />
  );
}

function RecentShelf() {
  return (
    <Band aria-labelledby="past-picks">
      <Flex
        justifyContent="space-between"
        alignItems="flex-end"
        flexWrap="wrap"
        gap="3"
        mb="5"
      >
        <div>
          <Eyebrow icon="book-bookmark">Past picks</Eyebrow>
          <Title as="h2" id="past-picks" textSize="3" mt="3" mb="0">
            What we read lately, and what we thought
          </Title>
        </div>
        <Button as={Link} to="/books" color="ghost">
          <span>All our past picks</span>
          <Icon name="arrow-right" />
        </Button>
      </Flex>
      <Columns isMobile isMultiline>
        {PAST.slice(0, 6).map(book => (
          <Column
            key={book.slug}
            sizeMobile="half"
            sizeTablet="one-third"
            sizeDesktop="2"
          >
            <Link to={bookPath(book.slug)}>
              <Cover book={book} decorative />
              <Span display="block" textSize="7" textColor="grey" mt="2">
                {book.read}
              </Span>
              <Strong display="block">{book.title}</Strong>
            </Link>
            <Flex alignItems="center" gap="2">
              <Stars value={book.rating ?? 0} size="small" />
              <Span textSize="7" aria-hidden>
                {book.rating?.toFixed(1)}
              </Span>
            </Flex>
          </Column>
        ))}
      </Columns>
    </Band>
  );
}

function HowItWorks() {
  return (
    <Band tone="muted" aria-labelledby="how-it-works">
      <SectionHead
        id="how-it-works"
        icon="circle-question"
        eyebrow="How it works"
        title="Three things, once a month"
        text="No fees, no homework, no pressure to have read every page."
      />
      <Steps
        label="How the club works"
        steps={[
          {
            icon: 'book-open',
            title: 'Read the month’s book',
            text: 'At your own pace. The library holds copies for us, in large print and audio too.',
          },
          {
            icon: 'mug-hot',
            title: 'Come on the third Thursday',
            text: 'Bring your notes, a question or just yourself. Not finished? Come anyway; we flag spoilers.',
          },
          {
            icon: 'square-check',
            title: 'Nominate and vote',
            text: 'Each member puts one book forward a quarter, and everyone votes on what we read next.',
          },
        ]}
      />
    </Band>
  );
}

export function Home() {
  return (
    <>
      <Hero />
      <ThisMonth />
      <ComingUp />
      <VoteBand />
      <RecentShelf />
      <HowItWorks />
    </>
  );
}
