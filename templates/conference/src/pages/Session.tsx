import { Link as RouterLink, useParams } from 'react-router';
import {
  Avatar,
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  CopyButton,
  Divider,
  Flex,
  Icon,
  IconText,
  Link,
  Paragraph,
  Rate,
  Span,
  Strong,
  Title,
  ToggleButton,
} from '@allxsmith/bestax-bulma';
import { Band } from '../blocks/marketing-kit';
import { IconPoints } from '../composites/IconPoints';
import { PageHead } from '../composites/PageHead';
import { ToneTag, TrackTag } from '../composites/ToneTag';
import {
  DAYS,
  TALKS,
  clockRange,
  roomLabel,
  speakerByName,
  talkById,
} from '../content';
import { toggleSaved, useSaved } from '../saved';
import { NotFound } from './NotFound';

const Label = ({ children }: { children: string }) => (
  <Paragraph
    textSize="7"
    textWeight="semibold"
    textColor="grey"
    textTransform="uppercase"
    mb="3"
  >
    {children}
  </Paragraph>
);

export function Session() {
  const { talk: id = '' } = useParams();
  const talk = talkById(id);
  const saved = useSaved();
  if (!talk) return <NotFound />;
  const day = DAYS.find(each => each.id === talk.day);
  const person = talk.who ? speakerByName(talk.who) : undefined;
  const beside = TALKS.filter(
    other =>
      other.day === talk.day && other.time === talk.time && other.id !== talk.id
  );
  const isSaved = saved.includes(talk.id);
  return (
    <>
      <PageHead
        crumbs={[['Schedule', '/schedule'], [day?.date ?? 'Session']]}
        eyebrow={
          <Flex flexWrap="wrap" gap="2">
            <TrackTag track={talk.track} />
            <ToneTag tone="dark" icon="microphone-lines">
              {talk.kind} · {talk.mins} min
            </ToneTag>
            <ToneTag tone="dark" icon="signal">
              {talk.level}
            </ToneTag>
          </Flex>
        }
        title={talk.title}
        text={
          <Span
            display="flex"
            flexWrap="wrap"
            columnGap="5"
            rowGap="2"
            textSize="6"
          >
            {(
              [
                ['calendar-days', day?.date],
                ['clock', clockRange(talk.time, talk.ends)],
                ['location-dot', roomLabel(talk.room)],
                ['closed-captioning', 'Live captions'],
              ] as const
            ).map(([icon, words]) => (
              <IconText
                display="inline-flex"
                flexWrap="nowrap"
                key={icon}
                gap="1"
                iconProps={{ name: icon, textColor: 'grey' }}
              >
                {words}
              </IconText>
            ))}
          </Span>
        }
        aside={
          <Buttons>
            <ToggleButton
              color="primary"
              pressed={isSaved}
              onPressedChange={() => toggleSaved(talk.id)}
            >
              <Icon name="bookmark" />
              <span>
                {isSaved ? 'Saved to my schedule' : 'Add to my schedule'}
              </span>
            </ToggleButton>
            <CopyButton
              value={`https://glasspier.example/schedule/${talk.id}`}
              labels={{ copy: 'Copy link', copied: 'Link copied' }}
            />
          </Buttons>
        }
      />
      <Band>
        <Columns isDesktop gap="6">
          <Column>
            <Title as="h2" textSize="5" textWeight="semibold">
              About this {talk.kind.toLowerCase()}
            </Title>
            {talk.about.map(text => (
              <Paragraph key={text} mb="4">
                {text}
              </Paragraph>
            ))}
            {talk.takeaways && (
              <>
                <Title as="h3" textSize="6" textWeight="semibold" mt="5">
                  You’ll leave with
                </Title>
                <IconPoints
                  tone="success"
                  points={talk.takeaways.map(text => ['check', text])}
                />
              </>
            )}
            <Columns mt="5">
              <Column>
                <Box
                  className="glasspier-dashed"
                  shadow="shadowless"
                  fullHeight
                >
                  <IconText
                    display="inline-flex"
                    flexWrap="nowrap"
                    gap="1"
                    textWeight="semibold"
                    iconProps={{ name: 'film', textColor: 'grey' }}
                  >
                    Slides and recording
                  </IconText>
                  <Paragraph mt="1">
                    They’ll appear here a week after the talk.
                  </Paragraph>
                </Box>
              </Column>
              <Column>
                <Box
                  className="glasspier-dashed"
                  shadow="shadowless"
                  fullHeight
                >
                  <IconText
                    display="inline-flex"
                    flexWrap="nowrap"
                    gap="1"
                    textWeight="semibold"
                    iconProps={{ name: 'star-half-stroke', textColor: 'grey' }}
                  >
                    Rate this talk
                  </IconText>
                  <Block mt="2" mb="1">
                    <Rate
                      aria-label="Your rating, which opens when the talk ends"
                      disabled
                      value={0}
                    />
                  </Block>
                  <Paragraph textSize="7" textColor="grey">
                    Opens when the talk ends.
                  </Paragraph>
                </Box>
              </Column>
            </Columns>
          </Column>
          <Column size="4">
            {person && (
              <Box>
                <Label>Speaker</Label>
                <Flex alignItems="center" gap="3">
                  <Avatar name={person.name} size={64} color="primary" />
                  <Block mb="0">
                    <Strong textSize="5">{person.name}</Strong>
                    <Paragraph textSize="7">
                      {person.role}, {person.company}
                    </Paragraph>
                  </Block>
                </Flex>
                <Paragraph mt="4">{person.bio[0]}</Paragraph>
                <Button
                  as={RouterLink}
                  to={`/speakers/${person.id}`}
                  isFullwidth
                  mt="4"
                >
                  <span>Speaker page</span>
                  <Icon name="arrow-right" />
                </Button>
              </Box>
            )}
            {beside.length > 0 && (
              <Box>
                <Label>At the same time</Label>
                {beside.map((other, index) => (
                  <Block key={other.id} mb="0">
                    {index > 0 && <Divider my="3" />}
                    <Link
                      as={RouterLink}
                      to={`/schedule/${other.id}`}
                      textColor="inherit"
                      textWeight="medium"
                    >
                      {other.title}
                    </Link>
                    <Flex
                      flexWrap="wrap"
                      alignItems="center"
                      gap="2"
                      mt="2"
                      textSize="7"
                    >
                      <TrackTag track={other.track} />
                      <span>
                        {other.who} · {roomLabel(other.room)}
                      </span>
                    </Flex>
                  </Block>
                ))}
              </Box>
            )}
          </Column>
        </Columns>
      </Band>
    </>
  );
}
