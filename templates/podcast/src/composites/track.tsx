import type { Track } from '../blocks/audio-player';
import { chaptersOf, type Episode } from '../content';
import { EpisodeTile } from './EpisodeTile';

/**
 * An episode as the audio-player block plays one. The show has no audio
 * files, so no track has a `src` and the player's clock stands in: give
 * each episode its file here.
 */
export const trackOf = (one: Episode): Track => ({
  id: `episode-${one.n}`,
  title: one.title,
  subtitle: one.guest,
  duration: one.minutes * 60,
  chapters: chaptersOf(one),
  art: <EpisodeTile n={one.n} size="small" />,
});
