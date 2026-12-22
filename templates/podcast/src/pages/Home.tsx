import { Link as RouterLink, useOutletContext } from 'react-router';
import {
  Avatar,
  Block,
  Box,
  Button,
  Buttons,
  Cell,
  Column,
  Columns,
  Container,
  Divider,
  Flex,
  Grid,
  Icon,
  Link,
  Media,
  Paragraph,
  Section,
  Span,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { AudioPlayer, toggle, usePlayer } from '../blocks/audio-player';
import { CallToAction } from '../blocks/call-to-action';
import { BackdropHero } from '../blocks/hero';
import { NightStudio } from '../scenes/night-studio';
import { EpisodeRow } from '../composites/EpisodeRow';
import { EpisodeTile } from '../composites/EpisodeTile';
import { trackOf } from '../composites/track';
import { EPISODES, HOSTS, SHOW, latest } from '../content';
import type { Frame } from '../Layout';

/**
 * The home page: what the show is over a night sky, the latest episode
 * with its player, the few before it, the hosts, and how to support it.
 */
export function Home() {
  const { follow } = useOutletContext<Frame>();
  const first = latest();
  const track = trackOf(first);
  const player = usePlayer();
  const playing = player.playing && player.track?.id === track.id;
  return (
    <>
      <BackdropHero
        size="medium"
        backdrop={<NightStudio fit="cover" />}
        phoneArt={
          <Block mb="0" radius="large" overflow="hidden">
            {/* Closer in on the desk, past the calm wall on its left. */}
            <NightStudio style={{ width: '190%', marginLeft: '-90%' }} />
          </Block>
        }
      >
        <Columns>
          <Column sizeTablet="8" sizeDesktop="6">
            <Tag isRounded color="white">
              <Icon name="calendar-days" />
              <span>New episodes every other Tuesday</span>
            </Tag>
            <Title as="h1" textSize="1" textColor="white" mt="4" isSpaced>
              {SHOW.name}
            </Title>
            <Paragraph textSize="5" textColor="white" mb="5">
              Musicians take apart one song they made, from the first hum to the
              last fade, with the stems, the demos and the takes that didn’t
              make it.
            </Paragraph>
            <Buttons>
              <Button color="white" size="medium" onClick={() => toggle(track)}>
                <Icon name={playing ? 'pause' : 'play'} />
                <span>{playing ? 'Pause the latest' : 'Play the latest'}</span>
              </Button>
              <Button color="white" isOutlined size="medium" onClick={follow}>
                <Icon name="square-rss" />
                <span>Follow the show</span>
              </Button>
            </Buttons>
            <Flex flexWrap="wrap" alignItems="center" gap="4" textSize="7">
              <Span textColor="white">
                with {HOSTS[0].name} and {HOSTS[1].name}
              </Span>
              <Span textColor="white">
                <Icon name="star" size="small" /> {SHOW.rating}
              </Span>
            </Flex>
          </Column>
        </Columns>
      </BackdropHero>

      <Section>
        <Container>
          <Paragraph
            textSize="7"
            textWeight="semibold"
            textTransform="uppercase"
            textColor="grey"
          >
            Latest episode
          </Paragraph>
          <Columns gap="6">
            <Column isNarrow visibilityTouch="hidden">
              <EpisodeTile n={first.n} size="large" />
            </Column>
            <Column>
              <Paragraph textSize="7" textColor="grey" mb="1">
                Season {first.season} · Episode {first.n} · {first.dateLabel}
              </Paragraph>
              <Title as="h2" textSize="2" textSizeMobile="3" mb="3">
                <Link
                  as={RouterLink}
                  to={`/episodes/${first.n}`}
                  textColor="inherit"
                >
                  {first.title}
                </Link>
              </Title>
              <Paragraph textSize="5" mb="5">
                {first.text}
              </Paragraph>
              <AudioPlayer
                track={track}
                chapters
                line={`Episode ${first.n} · ${first.minutes} min`}
                aside={
                  <>
                    <Icon name="headphones" size="small" />{' '}
                    {first.listens.toLocaleString('en-US')} listens
                  </>
                }
              />
            </Column>
          </Columns>
        </Container>
      </Section>

      <Section pt="0">
        <Container>
          <Flex
            justifyContent="space-between"
            alignItems="baseline"
            flexWrap="wrap"
            gap="2"
            mb="5"
          >
            <Title as="h2" textSize="3" mb="0">
              Recent episodes
            </Title>
            <Link
              as={RouterLink}
              to="/episodes"
              textWeight="medium"
              textColor="primary"
              colorShade="on-scheme"
            >
              All {EPISODES.length} episodes <Icon name="arrow-right" />
            </Link>
          </Flex>
          {EPISODES.slice(1, 5).map((episode, index) => (
            <Block key={episode.n} mb="0">
              {index > 0 && <Divider my="5" />}
              <EpisodeRow episode={episode} />
            </Block>
          ))}
        </Container>
      </Section>

      <Section pt="0">
        <Container>
          <Title as="h2" textSize="3">
            Your hosts
          </Title>
          <Grid isFixed fixedCols={1} fixedColsTablet={2} gap={5}>
            {HOSTS.map(host => (
              <Cell key={host.name}>
                <Box fullHeight mb="0">
                  <Media>
                    <Media.Left>
                      <Avatar
                        name={host.name}
                        size="64x64"
                        color={host.color}
                      />
                    </Media.Left>
                    <Media.Content>
                      <Title as="h3" textSize="5" mb="1">
                        {host.name}
                      </Title>
                      <Paragraph
                        textSize="7"
                        textColor="primary"
                        colorShade="on-scheme"
                        mb="2"
                      >
                        {host.role}
                      </Paragraph>
                      <Paragraph>{host.bio}</Paragraph>
                    </Media.Content>
                  </Media>
                </Box>
              </Cell>
            ))}
          </Grid>
        </Container>
      </Section>

      <Section pt="0">
        <Container>
          <CallToAction
            icon="hand-holding-heart"
            title="Keep the show independent"
            text="No ads, ever. Supporters pay for the studio time and get a bonus episode each month."
            actions={
              <Button as={RouterLink} to="/support" color="white">
                <Icon name="heart" />
                <span>Become a supporter</span>
              </Button>
            }
          />
        </Container>
      </Section>
    </>
  );
}
