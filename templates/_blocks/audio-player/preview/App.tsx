import {
  Box,
  Container,
  Flex,
  Icon,
  IconButton,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  AudioPlayer,
  MiniPlayer,
  PlayButton,
  type Track,
} from './blocks/audio-player';

// The block on its own: two episodes of an invented podcast. Neither has an
// audio file, so the player's clock stands in for the sound.
const EPISODES: Track[] = [
  {
    id: 'ep-48',
    title: 'The bridge that took a year',
    subtitle: 'Odessa Vane',
    duration: 3130,
    chapters: [
      { at: 0, title: 'Cold open: the hum on the train' },
      { at: 192, title: 'Who Odessa was before the record' },
      { at: 700, title: 'Writing the verses in a week' },
      { at: 1085, title: 'The bridge that wouldn’t come' },
      { at: 1770, title: 'A borrowed cello' },
      {
        at: 2475,
        title: 'The long fade, and the night we kept every take of the ending',
      },
      { at: 2940, title: 'What’s next' },
    ],
  },
  {
    id: 'ep-47',
    title: 'A drum machine from a yard sale',
    subtitle: 'Felix Amari',
    duration: 2820,
  },
];

export default function App() {
  return (
    <>
      <Section>
        <Container breakpoint="tablet" isMax>
          <Title as="h1" size="4">
            The Long Fade
          </Title>
          <AudioPlayer
            track={EPISODES[0]}
            chapters
            line="Episode 48 · 52 min"
            aside={
              <>
                <Icon name="headphones" size="small" /> 18,402 listens
              </>
            }
            tools={
              <IconButton
                icon={<Icon name="share-nodes" />}
                aria-label="Share"
                color="ghost"
                textColor="inherit"
                size="small"
              />
            }
          />
          <Title as="h2" size="5" mt="6">
            More episodes
          </Title>
          {EPISODES.map(episode => (
            <Box key={episode.id}>
              <Flex alignItems="center" gap="4">
                <PlayButton track={episode} isOutlined />
                <span>
                  <Paragraph textWeight="semibold" mb="0">
                    {episode.title}
                  </Paragraph>
                  <Paragraph textSize="7" textColor="grey" mb="0">
                    with {episode.subtitle}
                  </Paragraph>
                </span>
              </Flex>
            </Box>
          ))}
        </Container>
      </Section>
      <MiniPlayer />
    </>
  );
}
