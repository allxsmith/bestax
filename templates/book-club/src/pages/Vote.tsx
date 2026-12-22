import { useState } from 'react';
import { Link } from 'react-router';
import {
  Avatars,
  Box,
  Button,
  Column,
  Columns,
  Flex,
  Icon,
  IconText,
  Paragraph,
  Progress,
  RadioCard,
  Radios,
  Span,
  Strong,
  Tag,
  Tags,
  Title,
  ToggleButton,
} from '@allxsmith/bestax-bulma';
import { Callout } from '../blocks/auth-kit';
import { Band, SoftTag } from '../blocks/marketing-kit';
import { useMember } from '../club';
import { Cover } from '../composites/Cover';
import { PageHead } from '../composites/PageHead';
import { Face, memberNamed, shortName, useNameOf } from '../composites/Person';
import {
  CANDIDATES,
  CLUB,
  MEMBERS,
  PITCHES,
  VOTES,
  type Book,
} from '../content';

/** The tally so far, the signed-in member's vote counted in. */
function useTally() {
  const { state } = useMember();
  const votes = (book: Book) =>
    VOTES[book.slug] + (state.vote === book.slug ? 1 : 0);
  const cast = CANDIDATES.reduce((sum, book) => sum + votes(book), 0);
  // Most votes first, and a tie goes to the book nominated first, which is
  // the order the ballot lists them in.
  const ranked = [...CANDIDATES].sort((a, b) => votes(b) - votes(a));
  return { votes, cast, ranked };
}

/** How many have voted, as the page's head shows it. */
function Turnout() {
  const { cast } = useTally();
  const share = Math.round((cast / CLUB.members) * 100);
  return (
    <Box mb="0">
      <Flex justifyContent="space-between" gap="5" mb="2">
        <Strong id="turnout">
          {cast} of {CLUB.members} have voted
        </Strong>
        <Span textColor="grey">{share}%</Span>
      </Flex>
      <Progress
        color="primary"
        size="small"
        value={cast}
        max={CLUB.members}
        aria-labelledby="turnout"
        mb="3"
      />
      <Avatars size="24x24" spacing="sm" max={9}>
        {MEMBERS.filter(member => !member.you)
          .slice(0, cast)
          .map(member => (
            <Face key={member.name} name={member.name} size="24x24" />
          ))}
      </Avatars>
    </Box>
  );
}

function Ballot({ onDone }: { onDone: () => void }) {
  const { state, change } = useMember();
  const nameOf = useNameOf();
  const [picked, setPicked] = useState(state.vote ?? '');
  return (
    <form
      aria-label="February’s ballot"
      onSubmit={event => {
        event.preventDefault();
        if (!picked) return;
        change(member => ({ ...member, vote: picked }));
        onDone();
      }}
    >
      <Radios
        as="fieldset"
        label="Choose one book"
        name="ballot"
        value={picked}
        onChange={setPicked}
      >
        {/* One column of cards: a group's own cards share a row. */}
        <Flex flexDirection="column" flexGrow="1" gap="3">
          {CANDIDATES.map(book => {
            const nominator = memberNamed(book.nominatedBy ?? '');
            return (
              <RadioCard key={book.slug} value={book.slug} color="primary">
                <Flex gap="4" alignItems="flex-start">
                  <Cover book={book} decorative width="5rem" />
                  <Flex flexDirection="column" gap="2">
                    <Title as="p" textSize="5" mb="0">
                      {book.title}
                    </Title>
                    <Span textSize="7">by {book.author}</Span>
                    <Tags mb="0">
                      <Tag>{book.genre}</Tag>
                      <Tag>
                        <Icon name="file-lines" size="small" />
                        <span>{book.pages} pages</span>
                      </Tag>
                    </Tags>
                    <Span textSize="7">{book.blurb}</Span>
                  </Flex>
                </Flex>
                <Flex gap="3" alignItems="center" mt="4">
                  <Face name={book.nominatedBy ?? ''} size="32x32" />
                  <Span textSize="7">
                    “{PITCHES[book.slug]}”
                    <Span display="block" textColor="grey">
                      Nominated by{' '}
                      {shortName(nameOf(nominator, book.nominatedBy))}
                    </Span>
                  </Span>
                </Flex>
              </RadioCard>
            );
          })}
        </Flex>
      </Radios>
      <Flex alignItems="center" gap="4" flexWrap="wrap" mt="5">
        <Button type="submit" color="primary" size="medium" disabled={!picked}>
          <Icon name="square-check" />
          <span>{state.vote ? 'Change my vote' : 'Cast my vote'}</span>
        </Button>
        {state.vote && (
          <Button type="button" onClick={onDone}>
            Keep my vote
          </Button>
        )}
        <Span textSize="7" textColor="grey">
          Your vote is private. You’ll see the results once you’ve voted.
        </Span>
      </Flex>
    </form>
  );
}

function Results({ onChange }: { onChange: () => void }) {
  const { state, name } = useMember();
  const { votes, cast, ranked } = useTally();
  const mine = CANDIDATES.find(book => book.slug === state.vote);
  return (
    <>
      <Callout
        icon="circle-check"
        tone="success"
        title={`Thanks, ${name.split(' ')[0]}. Your vote is in.`}
        role="status"
        mb="3"
      >
        You voted for {mine?.title}. We’ll announce February’s book on Monday
        morning.
      </Callout>
      <Button size="small" onClick={onChange} mb="5">
        <Icon name="rotate-left" />
        <span>Change my vote</span>
      </Button>
      <Title as="h2" textSize="4">
        Results so far
      </Title>
      {ranked.map((book, place) => {
        const share = Math.round((votes(book) / cast) * 100);
        const leading = place === 0;
        return (
          <Box key={book.slug} mb="3">
            <Flex gap="4" alignItems="center">
              <Cover book={book} decorative width="3.5rem" />
              <Flex flexDirection="column" flexGrow="1" gap="1">
                <Flex alignItems="center" gap="2" flexWrap="wrap">
                  <Link to={`/books/${book.slug}`}>
                    <Strong id={`result-${book.slug}`}>{book.title}</Strong>
                  </Link>
                  {book === mine && (
                    <SoftTag icon="check" isRounded>
                      Your vote
                    </SoftTag>
                  )}
                  {leading && (
                    <SoftTag color="success" icon="arrow-trend-up" isRounded>
                      Leading
                    </SoftTag>
                  )}
                </Flex>
                <Span textSize="7" textColor="grey">
                  {book.author}
                </Span>
                <Flex alignItems="center" gap="3">
                  <Progress
                    color={leading ? 'success' : 'primary'}
                    size="small"
                    value={votes(book)}
                    max={cast}
                    aria-labelledby={`result-${book.slug}`}
                    mb="0"
                  />
                  <Span textSize="7" flexShrink="0">
                    <Strong>{share}%</Strong> · {votes(book)} votes
                  </Span>
                </Flex>
              </Flex>
            </Flex>
          </Box>
        );
      })}
      <IconText
        iconProps={{ name: 'scale-balanced' }}
        display="inline-flex"
        flexWrap="nowrap"
        textSize="7"
        textColor="grey"
      >
        A tie goes to the book nominated first.
      </IconText>
    </>
  );
}

function Aside() {
  const { state, change } = useMember();
  return (
    <>
      <Box>
        <Title as="h2" textSize="5">
          How voting works
        </Title>
        <Flex flexDirection="column" gap="1" textSize="7">
          {[
            [
              'user-check',
              'One vote each, and you can change it until it closes.',
            ],
            ['hand-point-up', 'Every member can nominate one book a quarter.'],
            ['scale-balanced', 'A tie goes to the book nominated first.'],
            [
              'book-bookmark',
              'Books that lose stay on the list for next time.',
            ],
          ].map(([icon, text]) => (
            <IconText
              iconProps={{
                name: icon,
                textColor: 'primary',
                colorShade: 'on-scheme',
              }}
              display="inline-flex"
              flexWrap="nowrap"
              key={text}
            >
              {text}
            </IconText>
          ))}
        </Flex>
      </Box>
      <Box bgColor="scheme-main-bis" hasShadow={false}>
        <Flex gap="3" alignItems="flex-start">
          <Icon name="lightbulb" textColor="warning" />
          <div>
            <Strong>Nominations for March</Strong>
            <Paragraph textSize="7" mt="1" mb="3">
              Open on January 4. Start thinking about the book you’d put
              forward.
            </Paragraph>
            <ToggleButton
              size="small"
              color="primary"
              pressed={state.remind}
              onPressedChange={remind =>
                change(member => ({ ...member, remind }))
              }
            >
              <Icon name="bell" />
              <span>Remind me</span>
            </ToggleButton>
          </div>
        </Flex>
      </Box>
    </>
  );
}

export function Vote() {
  const { state } = useMember();
  const [changing, setChanging] = useState(false);
  const voted = Boolean(state.vote) && !changing;
  return (
    <>
      <PageHead
        crumb="Vote"
        tag={
          <SoftTag color="success" icon="circle-dot" isRounded>
            Voting open until Sunday, December 20, 9:00 PM
          </SoftTag>
        }
        title="Pick February’s book"
        text="Four members nominated a book for our meeting on February 18. Everyone gets one vote, and you can change yours until voting closes."
        actions={<Turnout />}
      />
      <Band>
        <Columns isDesktop gap="6">
          <Column>
            {voted ? (
              <Results onChange={() => setChanging(true)} />
            ) : (
              <Ballot onDone={() => setChanging(false)} />
            )}
          </Column>
          <Column sizeDesktop="4">
            <Aside />
          </Column>
        </Columns>
      </Band>
    </>
  );
}
