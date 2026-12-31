import { useEffect, useState } from 'react';
import {
  Link as RouterLink,
  useParams,
  useSearchParams,
  useHref,
} from 'react-router';
import {
  Avatar,
  Block,
  Box,
  Breadcrumb,
  Button,
  Column,
  Columns,
  Container,
  Content,
  CopyButton,
  EmptyState,
  Flex,
  Icon,
  Input,
  Level,
  Link,
  Media,
  Paragraph,
  Section,
  Span,
  Strong,
  Tabs,
  Tag,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import { BarChart } from '@allxsmith/bestax-charts';
import {
  AudioPlayer,
  formatTime,
  load,
  seek,
  usePlayer,
} from '../blocks/audio-player';
import { ChartPanel } from '../blocks/chart-panel';
import { saveFile } from '../blocks/file-save';
import { EpisodeTile } from '../composites/EpisodeTile';
import { trackOf } from '../composites/track';
import { useTitle } from '../composites/useTitle';
import {
  episodeOf,
  firstWeekOf,
  moreLike,
  songsOf,
  transcriptOf,
  type Episode,
} from '../content';
import { NotFound } from './NotFound';

/** A time that moves the player to it, loading the episode first if need be. */
function TimeLink({ episode, at }: { episode: Episode; at: number }) {
  const { track } = usePlayer();
  const mine = trackOf(episode);
  return (
    <Button
      color="ghost"
      size="small"
      aria-label={`Go to ${formatTime(at)}`}
      onClick={() => {
        if (track?.id !== mine.id) load(mine);
        seek(at);
      }}
    >
      {formatTime(at)}
    </Button>
  );
}

function Notes({ episode }: { episode: Episode }) {
  return (
    <Content size="medium">
      <p>{episode.text}</p>
      <p>
        We play the first recording of “{episode.song}”, the versions between,
        and the take that worked, in the order they happened, and ask why each
        change was made.
      </p>
      <h3>In this episode</h3>
      <ul>
        <li>Where “{episode.song}” started, and what it sounded like then</li>
        <li>The change that nearly didn’t happen</li>
        <li>How {episode.guest} knew when to stop</li>
      </ul>
    </Content>
  );
}

/**
 * How long the last line is said for, in seconds. Every other line ends at
 * the next one's start, and the transcript is a stretch of the episode, not
 * all of it.
 */
const LAST_LINE = 10;

/**
 * The transcript, with a box that narrows it to the lines holding a word,
 * a download of it as a text file, and the line being said marked while
 * the episode plays.
 */
function Transcript({ episode }: { episode: Episode }) {
  const [find, setFind] = useState('');
  const player = usePlayer();
  const lines = transcriptOf(episode);
  const words = find.trim().toLowerCase();
  const shown = lines.filter(
    line => !words || `${line.who} ${line.words}`.toLowerCase().includes(words)
  );
  const mine = player.track?.id === trackOf(episode).id;
  const over = lines[lines.length - 1].at + LAST_LINE;
  const saying =
    mine && player.position < over
      ? lines.reduce(
          (found, line, index) => (line.at <= player.position ? index : found),
          -1
        )
      : -1;
  const save = () =>
    saveFile(
      `the-long-fade-episode-${episode.n}.txt`,
      lines
        .map(line => `[${formatTime(line.at)}] ${line.who}: ${line.words}`)
        .join('\n'),
      'text/plain;charset=utf-8'
    );
  return (
    <>
      <Level>
        <Level.Left>
          <Input
            type="search"
            aria-label="Find in the transcript"
            placeholder="Find in the transcript"
            iconLeftName="magnifying-glass"
            value={find}
            onChange={event => setFind(event.target.value)}
          />
        </Level.Left>
        <Level.Right>
          <Button size="small" onClick={save}>
            <Icon name="download" />
            <span>Download</span>
          </Button>
        </Level.Right>
      </Level>
      <Paragraph role="status" textSize="7" textColor="grey">
        {words
          ? `${shown.length} of ${lines.length} lines`
          : 'A stretch of the episode, around its turning point.'}
      </Paragraph>
      {shown.length === 0 && (
        <EmptyState
          icon={<Icon name="magnifying-glass" />}
          title="No lines match"
          description="Try fewer words, or the name of whoever says it."
        />
      )}
      {shown.map(line => {
        const current = lines.indexOf(line) === saying;
        return (
          <Flex
            key={line.at}
            gap="3"
            p="3"
            radius="normal"
            bgColor={current ? 'primary' : undefined}
            backgroundColorShade={current ? 'soft' : undefined}
            aria-current={current ? 'true' : undefined}
          >
            <TimeLink episode={episode} at={line.at} />
            <Block mb="0">
              <Paragraph textSize="7" textWeight="semibold" mb="1">
                {line.who}
              </Paragraph>
              <Paragraph mb="0">{line.words}</Paragraph>
            </Block>
          </Flex>
        );
      })}
    </>
  );
}

function Songs({ episode }: { episode: Episode }) {
  return (
    <>
      <Paragraph textColor="grey">
        The recordings we play, in order. Each one starts at its time.
      </Paragraph>
      {songsOf(episode).map(song => (
        <Flex key={song.at} alignItems="center" gap="3" py="2">
          <TimeLink episode={episode} at={song.at} />
          <Span flexGrow="1">{song.title}</Span>
          <Tag isRounded>{song.kind}</Tag>
        </Flex>
      ))}
    </>
  );
}

/**
 * An episode: its player with chapters, then its notes, transcript and
 * songs in tabs, beside the guest, its first week and more like it.
 */
export function EpisodePage() {
  const { number = '' } = useParams();
  const episode = episodeOf(Number(number));
  useTitle(episode?.title);
  // A shared link names a time (?t=seconds): the episode is loaded there,
  // paused, since a browser won't start sound nobody asked for.
  // The time then leaves the address, so coming back to the page doesn't
  // stop what is playing by then.
  const [params, setParams] = useSearchParams();
  const at = Number(params.get('t'));
  useEffect(() => {
    if (!episode || !(at > 0)) return;
    if (at < episode.minutes * 60) {
      load(trackOf(episode));
      seek(at);
    }
    setParams(
      before => {
        before.delete('t');
        return before;
      },
      { replace: true, preventScrollReset: true }
    );
  }, [episode, at, setParams]);
  if (!episode) return <NotFound />;
  const week = firstWeekOf(episode);
  return (
    <Section>
      <Container>
        <Breadcrumb aria-label="You are here">
          <li>
            <RouterLink to="/episodes">Episodes</RouterLink>
          </li>
          <li>
            <RouterLink to={`/episodes?season=${episode.season}`}>
              Season {episode.season}
            </RouterLink>
          </li>
          <li className="is-active">
            <RouterLink aria-current="page" to={`/episodes/${episode.n}`}>
              Episode {episode.n}
            </RouterLink>
          </li>
        </Breadcrumb>
        <Columns isDesktop gap="6">
          <Column size="8">
            <Flex gap="5" alignItems="flex-start">
              <Block mb="0" visibilityMobile="hidden">
                <EpisodeTile n={episode.n} size="large" />
              </Block>
              <Block mb="0">
                <Paragraph textSize="7" textColor="grey" mb="1">
                  Season {episode.season} · Episode {episode.n} ·{' '}
                  {episode.dateLabel} · {episode.minutes} min
                </Paragraph>
                <Title as="h1" textSize="2" textSizeMobile="3" mb="3">
                  {episode.title}
                </Title>
                <Tags>
                  {episode.tags.map(tag => (
                    <Tag key={tag} isRounded>
                      {tag}
                    </Tag>
                  ))}
                </Tags>
              </Block>
            </Flex>
            <Block mt="5">
              {/* A new episode's player and tabs start over. */}
              <AudioPlayer
                key={episode.n}
                track={trackOf(episode)}
                chapters
                line={`Episode ${episode.n} · ${episode.minutes} min`}
                aside={
                  <>
                    <Icon name="headphones" size="small" />{' '}
                    {episode.listens.toLocaleString('en-US')} listens
                  </>
                }
                tools={<Share episode={episode} />}
              />
            </Block>
            <Tabs key={episode.n} defaultValue={0}>
              <Tabs.List>
                <Tabs.Tab index={0}>
                  <Icon name="file-lines" size="small" />
                  <span>Show notes</span>
                </Tabs.Tab>
                <Tabs.Tab index={1}>
                  <Icon name="quote-left" size="small" />
                  <span>Transcript</span>
                </Tabs.Tab>
                <Tabs.Tab index={2}>
                  <Icon name="music" size="small" />
                  <span>Songs</span>
                </Tabs.Tab>
              </Tabs.List>
              <Tabs.Content>
                <Tabs.Content.Item index={0}>
                  <Notes episode={episode} />
                </Tabs.Content.Item>
                <Tabs.Content.Item index={1}>
                  <Transcript episode={episode} />
                </Tabs.Content.Item>
                <Tabs.Content.Item index={2}>
                  <Songs episode={episode} />
                </Tabs.Content.Item>
              </Tabs.Content>
            </Tabs>
          </Column>
          <Column>
            <Box>
              <Paragraph
                textSize="7"
                textWeight="semibold"
                textTransform="uppercase"
                textColor="grey"
              >
                Guest
              </Paragraph>
              <Media>
                <Media.Left>
                  <Avatar name={episode.guest} size="48x48" color="danger" />
                </Media.Left>
                <Media.Content>
                  <Strong display="block">{episode.guest}</Strong>
                  <Span textSize="7" textColor="grey">
                    {episode.role}
                  </Span>
                </Media.Content>
              </Media>
              <Paragraph textSize="7" mt="3">
                {episode.bio}
              </Paragraph>
            </Box>
            <ChartPanel
              title="Its first week"
              figure={week
                .reduce((sum, day) => sum + day.listens, 0)
                .toLocaleString('en-US')}
              figureLabel="listens in seven days"
            >
              <BarChart
                label={`Listens to episode ${episode.n} on each of its first seven days`}
                data={week}
                dataKey="day"
                series={[
                  { name: 'listens', label: 'Listens', color: 'primary' },
                ]}
                height={180}
              />
            </ChartPanel>
            <Box bgColor="scheme-main-bis" shadow="shadowless" mt="5">
              <Title as="h2" textSize="6">
                More like this
              </Title>
              {moreLike(episode, 3).map(other => (
                <Flex key={other.n} alignItems="center" gap="3" mb="3">
                  <EpisodeTile n={other.n} size="small" />
                  <Block mb="0">
                    <Link
                      as={RouterLink}
                      to={`/episodes/${other.n}`}
                      display="block"
                      textWeight="medium"
                      textColor="inherit"
                    >
                      {other.title}
                    </Link>
                    <Span textSize="7" textColor="grey">
                      {other.guest} · {other.minutes} min
                    </Span>
                  </Block>
                </Flex>
              ))}
            </Box>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}

/** Copies a link to the episode at the time it has reached. */
function Share({ episode }: { episode: Episode }) {
  const { track, position } = usePlayer();
  const at = track?.id === trackOf(episode).id ? Math.floor(position) : 0;
  const href = useHref(`/episodes/${episode.n}${at ? `?t=${at}` : ''}`);
  return (
    <CopyButton
      value={new URL(href, window.location.href).href}
      showLabel={false}
      labels={{ copy: 'Copy a link to this time' }}
      color="ghost"
      textColor="inherit"
    />
  );
}
