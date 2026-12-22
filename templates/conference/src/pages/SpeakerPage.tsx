import { Link as RouterLink, useParams } from 'react-router';
import {
  Avatar,
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Flex,
  Icon,
  IconText,
  Paragraph,
  Span,
  Strong,
  Title,
  ToggleButton,
} from '@allxsmith/bestax-bulma';
import { Band } from '../blocks/marketing-kit';
import { PageHead } from '../composites/PageHead';
import { ToneTag, TrackTag } from '../composites/ToneTag';
import {
  DAYS,
  SPEAKERS,
  TALKS,
  clockRange,
  roomLabel,
  speaker,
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

export function SpeakerPage() {
  const { speaker: id = '' } = useParams();
  const person = speaker(id);
  const saved = useSaved();
  if (!person) return <NotFound />;
  const keynote = person.track === 'keynote';
  const talks = TALKS.filter(talk => talk.who === person.name);
  const other = SPEAKERS.find(
    each => each.track === person.track && each.id !== person.id
  );
  const first = person.name.split(' ')[0];
  return (
    <>
      <PageHead
        crumbs={[['Speakers', '/speakers'], [person.name]]}
        eyebrow={
          <Flex alignItems="center" gap="4">
            <Avatar name={person.name} size={96} color="primary" />
            {keynote ? (
              <ToneTag tone="warning" icon="star" isRounded>
                Keynote
              </ToneTag>
            ) : (
              <TrackTag track={person.track} />
            )}
          </Flex>
        }
        title={person.name}
        text={
          <>
            {person.role}, {person.company} ·{' '}
            <IconText
              display="inline-flex"
              flexWrap="nowrap"
              gap="1"
              iconProps={{ name: 'location-dot', textColor: 'grey' }}
            >
              {person.city}
            </IconText>
          </>
        }
      />
      <Band>
        <Columns isDesktop gap="6">
          <Column>
            <Title as="h2" textSize="5" textWeight="semibold">
              About {first}
            </Title>
            {person.bio.map(text => (
              <Paragraph key={text} mb="4">
                {text}
              </Paragraph>
            ))}
            {person.site && (
              <IconText
                display="inline-flex"
                flexWrap="nowrap"
                textColor="grey"
                gap="1"
                iconProps={{ name: 'globe' }}
              >
                {person.site}
              </IconText>
            )}
            <Title as="h2" textSize="5" textWeight="semibold" mt="6">
              At Glasspier 2027
            </Title>
            {talks.map(talk => {
              const on = saved.includes(talk.id);
              return (
                <Box key={talk.id}>
                  <Flex flexWrap="wrap" alignItems="center" gap="2">
                    <TrackTag track={talk.track} />
                    <Span textSize="7" textColor="grey">
                      {DAYS.find(day => day.id === talk.day)?.date} ·{' '}
                      {clockRange(talk.time, talk.ends)} ·{' '}
                      {roomLabel(talk.room)}
                    </Span>
                  </Flex>
                  <Title
                    as="h3"
                    textSize="5"
                    textWeight="semibold"
                    mt="2"
                    mb="2"
                  >
                    {talk.title}
                  </Title>
                  <Paragraph>{talk.about[0]}</Paragraph>
                  <Buttons mt="4">
                    <ToggleButton
                      size="small"
                      color="primary"
                      pressed={on}
                      onPressedChange={() => toggleSaved(talk.id)}
                    >
                      <Icon name="bookmark" />
                      <span>
                        {on ? 'Saved to my schedule' : 'Add to my schedule'}
                      </span>
                    </ToggleButton>
                    <Button
                      as={RouterLink}
                      to={`/schedule/${talk.id}`}
                      size="small"
                    >
                      <span>Talk details</span>
                      <Icon name="arrow-right" />
                    </Button>
                  </Buttons>
                </Box>
              );
            })}
          </Column>
          <Column size="4">
            {person.past && (
              <Box>
                <Label>Past talks</Label>
                {person.past.map(([title, where]) => (
                  <Flex key={title} alignItems="center" gap="3" mb="3">
                    <Icon
                      name="play"
                      size="medium"
                      radius="normal"
                      bgColor="primary"
                      backgroundColorShade="soft"
                      textColor="primary"
                      colorShade="on-scheme"
                    />
                    <Block mb="0">
                      <Strong display="block">{title}</Strong>
                      <Span textSize="7">{where}</Span>
                    </Block>
                  </Flex>
                ))}
              </Box>
            )}
            {other && (
              <Box>
                <Label>
                  {keynote ? 'Also giving a keynote' : 'Also on this track'}
                </Label>
                <Flex alignItems="center" gap="3">
                  <Avatar name={other.name} size={48} color="info" />
                  <Block mb="0">
                    <Strong display="block">{other.name}</Strong>
                    <Span textSize="7">
                      {other.role}, {other.company}
                    </Span>
                  </Block>
                </Flex>
                <Button
                  as={RouterLink}
                  to={`/speakers/${other.id}`}
                  isFullwidth
                  mt="4"
                >
                  <span>Speaker page</span>
                  <Icon name="arrow-right" />
                </Button>
              </Box>
            )}
          </Column>
        </Columns>
      </Band>
    </>
  );
}
