// An audio player: the full player for an episode's page, the bar that
// keeps playing under every page, and a play button for a list. All three
// read one store (./store), so they agree on what is playing.
import { useSyncExternalStore, type ReactNode } from 'react';
import {
  Block,
  Box,
  Button,
  Container,
  Flex,
  Icon,
  IconButton,
  Paragraph,
  Slider,
  Span,
} from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';
import './audio-player.css';
import {
  chapterAt,
  close,
  formatTime,
  getState,
  load,
  nextRate,
  seek,
  skip,
  subscribe,
  toggle,
  type PlayerState,
  type Track,
} from './store';

export {
  RATES,
  chapterAt,
  close,
  formatTime,
  load,
  nextRate,
  pause,
  play,
  seek,
  setRate,
  skip,
  toggle,
} from './store';
export type { Chapter, PlayerState, Track } from './store';

/** What is playing, where it has got to, and at what speed. */
export function usePlayer(): PlayerState {
  return useSyncExternalStore(subscribe, getState, getState);
}

/** A track as the store has it, or at rest at its start when another is current. */
function useTrack(track: Track) {
  const state = usePlayer();
  const current = state.track?.id === track.id;
  return {
    current,
    playing: current && state.playing,
    position: current ? state.position : 0,
    duration: current ? state.duration : track.duration,
    rate: state.rate,
  };
}

const speed = (rate: number) => `${rate}×`;

/**
 * A round button that plays a track, or pauses it while it plays. Its name
 * says which, for a list of many: "Play The bridge that took a year".
 */
export function PlayButton({
  track,
  size,
  color = 'primary',
  isOutlined,
}: {
  track: Track;
  size?: 'small' | 'medium' | 'large';
  color?: 'primary' | 'link' | 'white';
  isOutlined?: boolean;
}) {
  const { playing } = useTrack(track);
  return (
    <IconButton
      icon={<Icon name={playing ? 'pause' : 'play'} />}
      aria-label={`${playing ? 'Pause' : 'Play'} ${track.title}`}
      color={color}
      size={size}
      isOutlined={isOutlined}
      isRounded
      onClick={() => toggle(track)}
    />
  );
}

/** Back 15 seconds and forward 30, around whatever goes between them. */
function Skips({
  children,
  disabled,
  hiddenOnPhone,
}: {
  children: ReactNode;
  disabled?: boolean;
  hiddenOnPhone?: boolean;
}) {
  const hide = hiddenOnPhone ? 'hidden' : undefined;
  return (
    <>
      <IconButton
        icon={<Icon name="rotate-left" />}
        aria-label="Back 15 seconds"
        color="ghost"
        textColor="inherit"
        isRounded
        visibilityMobile={hide}
        disabled={disabled}
        onClick={() => skip(-15)}
      />
      {children}
      <IconButton
        icon={<Icon name="rotate-right" />}
        aria-label="Forward 30 seconds"
        color="ghost"
        textColor="inherit"
        isRounded
        visibilityMobile={hide}
        disabled={disabled}
        onClick={() => skip(30)}
      />
    </>
  );
}

export interface AudioPlayerProps {
  track: Track;
  /** The track's chapters as a list under the controls, each a button. */
  chapters?: boolean;
  /** A line over the title while the track is at rest, such as its number and length. */
  line?: ReactNode;
  /** Beside the title from a tablet up, such as how often it was heard. */
  aside?: ReactNode;
  /** At the controls' right, such as a share button. */
  tools?: ReactNode;
}

/**
 * The full player, in a box: what is playing, the position on a slider
 * with the time gone and the time left, speed, skip and play, and the
 * chapters. It plays its own track: until that is the current one it rests
 * at the start, and its play button makes it current.
 */
export function AudioPlayer({
  track,
  chapters,
  line,
  aside,
  tools,
}: AudioPlayerProps) {
  const { current, playing, position, duration, rate } = useTrack(track);
  const list = track.chapters ?? [];
  // The longest time, in characters, is the width of the times' column.
  const timeWidth = Math.max(
    0,
    ...list.map(item => formatTime(item.at).length)
  );
  const chapter = current ? chapterAt(list, position) : -1;
  const inChapter = current && position > 0 && chapter >= 0;
  // Moving the slider on a track at rest makes it the current one, paused
  // at that time.
  const moveTo = (seconds: number) => {
    if (!current) load(track);
    seek(seconds);
  };
  return (
    <Box mb="0">
      <Flex alignItems="center" gap="4">
        <Block mb="0" flexGrow="1" overflow="hidden">
          <Paragraph textSize="7" textColor="grey" mb="1">
            {inChapter
              ? `${playing ? 'Now playing' : 'Paused'} · Chapter ${chapter + 1} of ${list.length}`
              : (line ?? track.subtitle)}
          </Paragraph>
          <Paragraph textWeight="semibold" mb="0">
            {inChapter ? list[chapter].title : track.title}
          </Paragraph>
        </Block>
        {aside && (
          <Span textSize="7" textColor="grey" visibilityMobile="hidden">
            {aside}
          </Span>
        )}
      </Flex>
      <Block mt="4" mb="1">
        <Slider
          ariaLabel="Position"
          color="primary"
          size="small"
          isRounded
          min={0}
          max={Math.max(1, Math.round(duration))}
          step={1}
          value={Math.round(position)}
          tooltip="hidden"
          getAriaValueText={value =>
            `${formatTime(value)} of ${formatTime(duration)}`
          }
          onChange={moveTo}
        />
      </Block>
      <Flex justifyContent="space-between" textSize="7" textColor="grey">
        <span>{formatTime(position)}</span>
        <span>-{formatTime(duration - position)}</span>
      </Flex>
      <Flex alignItems="center" justifyContent="space-between" mt="2">
        <Button
          size="small"
          aria-label={`Speed, ${speed(rate)}`}
          onClick={nextRate}
        >
          {speed(rate)}
        </Button>
        <Flex alignItems="center" gap="3">
          <Skips disabled={!current}>
            <PlayButton track={track} size="large" />
          </Skips>
        </Flex>
        <Block mb="0">{tools}</Block>
      </Flex>
      {chapters && list.length > 0 && (
        <Flex as="ul" flexDirection="column" mt="4" aria-label="Chapters">
          {list.map((item, index) => (
            <li key={item.at}>
              <Button
                className="audio-chapter"
                color="ghost"
                isFullwidth
                px="0"
                textColor={index === chapter ? 'primary' : 'inherit'}
                colorShade={index === chapter ? 'on-scheme' : undefined}
                textWeight={index === chapter ? 'semibold' : undefined}
                aria-current={index === chapter ? 'true' : undefined}
                onClick={() => {
                  if (!current) toggle(track);
                  seek(item.at);
                }}
              >
                <Span
                  className="audio-chapter-time"
                  textSize="7"
                  textColor="grey"
                  mr="3"
                  style={{ minWidth: `${timeWidth}ch` }}
                >
                  {formatTime(item.at)}
                </Span>
                <Span flexGrow="1" textAlign="left">
                  {item.title}
                </Span>
                {index === chapter ? (
                  <Icon name="volume-high" size="small" mr="0" />
                ) : index < chapter ? (
                  <Icon name="check" size="small" textColor="grey" mr="0" />
                ) : null}
              </Button>
            </li>
          ))}
        </Flex>
      )}
    </Box>
  );
}

/**
 * The bar at the foot of the window while a track is loaded: its art, its
 * title, its line and the time, skip from a tablet up, play and close. It
 * shows nothing with no track. It also leaves a gap of its own height in
 * the page, so put it last in the layout and the footer's end stays in
 * reach. `end` goes after the close button, for a spacer under something
 * else fixed in that corner.
 */
export function MiniPlayer({ end }: { end?: ReactNode }) {
  const { track, playing, position, duration } = usePlayer();
  if (!track) return null;
  const bar = (
    <Container>
      <Flex alignItems="center" gap="3" py="2" px="4">
        {track.art}
        <Block mb="0" flexGrow="1" overflow="hidden">
          <Paragraph textSize="7" textWeight="semibold" mb="0">
            {track.title}
          </Paragraph>
          <Paragraph textSize="7" textColor="grey" mb="0">
            {track.subtitle ? `${track.subtitle} · ` : ''}
            {formatTime(position)} of {formatTime(duration)}
          </Paragraph>
        </Block>
        <Skips hiddenOnPhone>
          <IconButton
            icon={<Icon name={playing ? 'pause' : 'play'} />}
            aria-label={playing ? 'Pause' : 'Play'}
            color="primary"
            isRounded
            onClick={() => toggle()}
          />
        </Skips>
        <IconButton
          icon={<Icon name="xmark" />}
          aria-label="Close the player"
          color="ghost"
          textColor="grey"
          isRounded
          onClick={close}
        />
        {end}
      </Flex>
    </Container>
  );
  return (
    <>
      {/* The same bar, unseen and in the page's flow, holds its height open. */}
      <Block mb="0" visibility="invisible" aria-hidden="true" inert>
        {bar}
      </Block>
      <section className="audio-mini-player" aria-label="Player">
        {bar}
      </section>
    </>
  );
}
