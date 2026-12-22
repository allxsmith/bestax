import { useColorMode } from '../blocks/color-scheme';
import { TintCover, type Post } from '../blocks/post-list';
import { CafeCounter } from '../scenes/cafe-counter';
import { CitySkyline } from '../scenes/city-skyline';
import { HearthDining } from '../scenes/hearth-dining';
import { Lighthouse } from '../scenes/lighthouse';
import { OpsSky } from '../scenes/ops-sky';
import { Stargazer } from '../scenes/stargazer';
import { writerOf, sectionOf, type SceneName, type Story } from '../content';

const SCENES = {
  lighthouse: Lighthouse,
  'city-skyline': CitySkyline,
  'cafe-counter': CafeCounter,
  stargazer: Stargazer,
  'hearth-dining': HearthDining,
  'ops-sky': OpsSky,
} satisfies Record<SceneName, unknown>;

/**
 * A story's art, filling the box it is put in: its scene from the scene
 * library, or for fiction a line from the story on a tint. `thumb` is a
 * list row's small cover, where a line wouldn't fit, so the tint holds its
 * quote mark alone. `still` holds a scene on one frame, as a list of many
 * does.
 */
export function StoryArt({
  story,
  still,
  thumb,
}: {
  story: Story;
  still?: boolean;
  thumb?: boolean;
}) {
  const { scheme } = useColorMode();
  const { art } = story;
  if ('quote' in art) {
    return (
      <TintCover
        color={art.tone}
        quote={thumb ? undefined : art.quote}
        family="secondary"
      />
    );
  }
  const Scene = SCENES[art.scene];
  // The café is a daylight scene, so it takes the dusk palette on a dark
  // page. The night scenes keep their own sky in both.
  const palette =
    art.scene === 'cafe-counter' && scheme === 'dark' ? 'dusk' : undefined;
  return <Scene fit="cover" seed={art.seed} still={still} palette={palette} />;
}

/** A story as the post-list block takes one. */
export function toPost(
  story: Story,
  options: { thumb?: boolean; category?: string } = {}
): Post {
  return {
    to: `/stories/${story.slug}`,
    title: story.title,
    category: options.category ?? sectionOf(story.section)?.label,
    dek: story.dek,
    byline: writerOf(story.writer)?.name,
    meta: story.length,
    cover: <StoryArt story={story} still thumb={options.thumb} />,
  };
}
