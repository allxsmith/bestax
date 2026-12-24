## Playing audio: audio-player

`src/blocks/audio-player/` plays an episode or a song. Its three components read one store, so
they agree on what is playing, and a change of page doesn't stop it.

- A `Track` is `{ id, title, subtitle, duration, src, chapters, art }`, with `duration` and each
  chapter's `at` in seconds. Give it a `src` and it plays through an `<audio>` element. Without
  one it makes no sound and a clock stands in, which is how the demo moves with no audio files:
  add each episode's file as its `src`.
- `AudioPlayer` is the full player for one track: the position on a `Slider`, the time gone and
  the time left, speed, back 15 seconds, play, forward 30, and with `chapters` the track's
  chapters as buttons. `line` shows over the title at rest, `aside` beside it from a tablet up,
  and `tools` at the controls' right, for a share button.
- `MiniPlayer` is the bar at the foot of the window while a track is loaded. Put it last in the
  layout every page shares: it leaves a gap of its own height so the footer stays in reach. `end`
  goes after its close button, for a spacer under anything else fixed in that corner.
- `PlayButton` plays a track from a list, and pauses it while it plays.
- `usePlayer()` gives `{ track, playing, position, duration, rate }`, and `toggle`, `play`,
  `pause`, `seek`, `skip`, `setRate`, `load` and `close` change it from anywhere. `formatTime`
  writes seconds as a clock does, and `RATES` holds the speeds the speed button steps through.
- `audio-player.css` holds what no helper sets: the bar is fixed to the window's foot, and a
  chapter's row starts at its left edge with the times in a column and a long title wrapping.
