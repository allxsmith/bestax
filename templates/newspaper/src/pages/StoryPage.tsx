import { useParams } from 'react-router';
import { BRIDGE, storyOf } from '../data/stories';
import { BridgeStory } from '../composites/BridgeStory';
import { PlainStory } from '../composites/PlainStory';
import { NotFound } from './NotFound';

/** A story: the one that changed all day, or one that ran as it is. */
export function StoryPage() {
  const { slug } = useParams();
  const story = storyOf(slug);
  if (!story || story.path) return <NotFound />;
  return story.slug === BRIDGE ? (
    <BridgeStory />
  ) : (
    <PlainStory key={story.slug} story={story} />
  );
}
