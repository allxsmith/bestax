import { useColorMode } from '../blocks/color-scheme';
import type { Story } from '../content';
import { SchoolStory } from '../scenes/school-story';

/** A story's picture, by day on a light page and at dusk on a dark one, filling its box. */
export function StoryCover({ story }: { story: Story }) {
  const { scheme } = useColorMode();
  return (
    <SchoolStory
      kind={story.picture}
      palette={scheme === 'dark' ? 'dusk' : 'day'}
      fit="cover"
    />
  );
}
