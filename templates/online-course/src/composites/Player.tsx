import { useEffect, useRef, useState } from 'react';
import {
  Block,
  Button,
  Flex,
  IconButton,
  Slider,
  Span,
} from '@allxsmith/bestax-bulma';
import {
  chapterAt,
  close,
  formatTime,
  load,
  nextRate,
  seek,
  skip,
  toggle,
  usePlayer,
} from '../blocks/audio-player';
import { getStudent, leaveAt, setDone } from '../course';
import { chapterTimes } from '../lessons';
import type { Lesson } from '../types';
import { LessonFigure } from './figures';

/** Where a lesson's video is up to, and the chapter it's in, from 0. */
export function useVideo(lesson: Lesson) {
  const { track, position, playing, duration, rate } = usePlayer();
  const here = track?.id === lesson.slug;
  const at = here ? position : 0;
  const times = chapterTimes(lesson);
  return {
    /** Whether the player holds this lesson yet. */
    here,
    at,
    playing: here && playing,
    duration: here ? duration : lesson.minutes * 60,
    rate,
    times,
    chapter: Math.max(0, chapterAt(times, at)),
  };
}

/** Brings the video into view, for a time picked further down the page. */
export const showPlayer = () =>
  document.querySelector('.noon-player')?.scrollIntoView({ block: 'nearest' });

/**
 * A lesson's video. There's no file: a drawing builds up against a clock,
 * with what's said as its captions. It opens where the student left it, keeps
 * its place when they go, and marks the lesson done at the end. For a real
 * video, put a video element where the drawing is and give the store its src.
 */
export function Player({ lesson }: { lesson: Lesson }) {
  const { here, at, playing, duration, rate, times, chapter } =
    useVideo(lesson);
  const [captions, setCaptions] = useState(true);
  const [full, setFull] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const atRef = useRef(0);
  const { slug, title, minutes, figure, chapters = [] } = lesson;

  useEffect(() => {
    load({ id: slug, title, duration: minutes * 60 });
    const left = getStudent().left[slug] ?? 0;
    atRef.current = left;
    seek(left);
    return () => {
      leaveAt(slug, atRef.current);
      close();
    };
  }, [slug, title, minutes]);

  const over = at > 0 && at >= duration;
  useEffect(() => {
    // A video watched to its end starts from the top next time.
    if (here) atRef.current = over ? 0 : at;
  }, [here, at, over]);
  useEffect(() => {
    if (over) setDone(slug, true);
  }, [over, slug]);
  // A page closed or reloaded keeps the place too.
  useEffect(() => {
    const keep = () => leaveAt(slug, atRef.current);
    window.addEventListener('pagehide', keep);
    return () => window.removeEventListener('pagehide', keep);
  }, [slug]);

  useEffect(() => {
    const onChange = () => setFull(document.fullscreenElement !== null);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);
  const flip = () =>
    void (
      document.fullscreenElement
        ? document.exitFullscreen()
        : boxRef.current?.requestFullscreen()
    )?.catch(() => undefined);

  return (
    <div
      ref={boxRef}
      className="noon-player"
      role="group"
      aria-label={`Video: ${title}`}
      data-theme="dark"
    >
      <div className="noon-screen">
        {figure && (
          <LessonFigure
            kind={figure}
            step={chapter + 1}
            last={slug === 'find-your-latitude'}
          />
        )}
      </div>
      {captions && (
        <Block className="noon-captions" mb="0" px="4" py="2">
          {chapters[chapter]?.says}
        </Block>
      )}
      <Block px="3" pt="3" pb="2" mb="0">
        <Slider
          ariaLabel="Place in the video"
          min={0}
          max={duration}
          value={Math.min(at, duration)}
          onChange={seek}
          marks={times.slice(1).map(({ at: value }) => ({ value }))}
          color="primary"
          size="small"
          getAriaValueText={value =>
            `${formatTime(value)} of ${formatTime(duration)}`
          }
        />
        <Flex alignItems="center" flexWrap="wrap" gap="1">
          <IconButton
            icon={playing ? 'pause' : 'play'}
            aria-label={playing ? 'Pause' : 'Play'}
            onClick={() => toggle()}
          />
          <IconButton
            icon="rotate-left"
            aria-label="Back 10 seconds"
            onClick={() => skip(-10)}
          />
          <IconButton
            icon="rotate-right"
            aria-label="Forward 10 seconds"
            onClick={() => skip(10)}
          />
          <Span textSize="7" ml="2" className="noon-time">
            {formatTime(at)}
            <Span visibilityMobile="hidden"> / {formatTime(duration)}</Span>
          </Span>
          <Button
            size="small"
            ml="auto"
            onClick={nextRate}
            aria-label={`Speed, ${rate}×`}
          >
            {rate}×
          </Button>
          <IconButton
            icon="closed-captioning"
            aria-label="Captions"
            aria-pressed={captions}
            color={captions ? 'primary' : undefined}
            onClick={() => setCaptions(on => !on)}
          />
          {document.fullscreenEnabled && (
            <IconButton
              icon={full ? 'compress' : 'expand'}
              aria-label={full ? 'Leave full screen' : 'Full screen'}
              onClick={flip}
            />
          )}
        </Flex>
      </Block>
    </div>
  );
}
