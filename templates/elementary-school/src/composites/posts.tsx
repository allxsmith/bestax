import type { Post } from '../blocks/post-list';
import { CATEGORIES, sayDay, storyPath, type Story } from '../content';
import { StoryCover } from './StoryCover';

/** A story as the post-list block takes it, its picture as the cover. */
export const asPost = (story: Story): Post => ({
  to: storyPath(story),
  title: story.title,
  category: {
    label: story.category,
    color: CATEGORIES[story.category].color,
  },
  dek: story.text,
  byline: `By ${story.by}`,
  meta: sayDay(story.date),
  cover: <StoryCover story={story} />,
});
