import { Link, useParams } from 'react-router';
import {
  Button,
  Buttons,
  Icon,
  Paragraph,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { Face } from '../composites/Face';
import { useTitle } from '../composites/hooks';
import { RuledHead, StoryRow } from '../composites/Story';
import { FollowButton } from '../composites/StoryTools';
import { WRITERS, ranIn, sectionOf, type Writer } from '../data/paper';
import { STORIES } from '../data/stories';
import { NotFound } from './NotFound';

function WriterView({ writer }: { writer: Writer }) {
  useTitle(writer.name);
  const first = writer.name.split(' ')[0]!;
  return (
    <div className="page-width page-body">
      <header className="writer-head">
        <Face name={writer.name} size="huge" />
        <div>
          <Title as="h1" className="hd is-writer" mb="0">
            {writer.name}
          </Title>
          <Paragraph className="is-quiet" mt="2">
            {writer.job}
          </Paragraph>
          <Paragraph className="read is-18">{writer.bio}</Paragraph>
          <Buttons mt="4" mb="0">
            <FollowButton id={writer.id} isPrimary>
              {`Follow ${first}`}
            </FollowButton>
            <Button
              as="a"
              href={`mailto:${first.toLowerCase()}@wrenmouthbell.example`}
            >
              <Icon name="envelope" />
              <Span>Write to {first}</Span>
            </Button>
          </Buttons>
        </div>
      </header>
      <div className="with-aside block-gap">
        <section aria-label={`Stories by ${writer.name}`}>
          <RuledHead>Stories</RuledHead>
          <div className="story-list">
            {STORIES.filter(story => story.by === writer.name).map(story => (
              <StoryRow
                key={story.slug}
                story={story}
                kicker={ranIn(sectionOf(story.section).name, story.posted)}
                size="is-30"
                hasDek
              />
            ))}
          </div>
        </section>
        <section aria-label="On the beat">
          <RuledHead>On the beat</RuledHead>
          <ul className="beat">
            {writer.beat.map(topic => (
              <li key={topic}>
                <Link
                  to={`/search?q=${encodeURIComponent(topic.toLowerCase())}`}
                >
                  {topic}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

/** A writer: who they are, what they wrote, and a way to follow them. */
export function WriterPage() {
  const { writer: id } = useParams();
  const writer = WRITERS.find(each => each.id === id);
  return writer ? <WriterView key={writer.id} writer={writer} /> : <NotFound />;
}
