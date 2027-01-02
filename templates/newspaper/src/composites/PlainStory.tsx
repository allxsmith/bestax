import { Link } from 'react-router';
import { Paragraph, Title } from '@allxsmith/bestax-bulma';
import { sectionOf, sectionPath, when } from '../data/paper';
import { moreAfter, pathOf, type Story } from '../data/stories';
import { Art } from './Art';
import { Byline } from './Face';
import { useTitle } from './hooks';
import { Kicker, RuledHead, StoryRow } from './Story';
import { StoryTools } from './StoryTools';

/** What else there is, down a story's side. */
export function MoreStories({
  story,
  title = 'More to read',
  hasDek,
}: {
  story: Story;
  title?: string;
  hasDek?: boolean;
}) {
  return (
    <section aria-label={title}>
      <RuledHead>{title}</RuledHead>
      <div className="story-list is-narrow">
        {moreAfter(story, 3).map(other => (
          <StoryRow
            key={other.slug}
            story={other}
            size="is-21"
            hasDek={hasDek}
          />
        ))}
      </div>
    </section>
  );
}

/** A story that ran once and stayed as it was. */
export function PlainStory({ story }: { story: Story }) {
  useTitle(story.title);
  const section = sectionOf(story.section);
  return (
    <article className="page-width page-body">
      <header className="story-head">
        <Kicker>
          <Link to={sectionPath(section.id)}>{section.name}</Link>
        </Kicker>
        <Title as="h1" className="hd is-story" mb="0">
          {story.title}
        </Title>
        <Paragraph className="read is-story-dek">{story.dek}</Paragraph>
      </header>
      <div className="story-bar">
        <Byline name={story.by} note={when(story.posted)} />
        <StoryTools
          slug={story.slug}
          title={story.title}
          path={pathOf(story)}
        />
      </div>
      <figure className="story-art">
        <Art art={story.art} className="is-banner" isDescribed />
        <figcaption>Drawing for The Bell</figcaption>
      </figure>
      <div className="with-aside is-story-body">
        <div className="story-words">
          {story.body.map(text => (
            <Paragraph key={text} className="read">
              {text}
            </Paragraph>
          ))}
        </div>
        <aside>
          <MoreStories story={story} />
        </aside>
      </div>
    </article>
  );
}
