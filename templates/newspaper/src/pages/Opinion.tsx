import { Link } from 'react-router';
import { Paragraph, Title } from '@allxsmith/bestax-bulma';
import { Face } from '../composites/Face';
import { useTitle } from '../composites/hooks';
import { Poll } from '../composites/Poll';
import { Headline, RuledHead } from '../composites/Story';
import { LETTERS } from '../data/opinion';
import { inSection, pathOf } from '../data/stories';

/** The columns, the letters and a show of hands. */
export function Opinion() {
  useTitle('Opinion');
  const columns = inSection('opinion');
  const lead =
    columns.find(story => story.slug === 'keep-the-ferry') ?? columns[0]!;
  return (
    <div className="page-width page-body">
      <div className="opinion-top">
        <article>
          <Face name={lead.by} size="large" />
          <Paragraph className="is-strong" mt="4">
            {lead.by}
          </Paragraph>
          <Title as="h1" className="hd is-opinion" mb="0">
            <Link to={pathOf(lead)}>{lead.title}</Link>
          </Title>
          <Paragraph className="read is-story-dek is-ink">
            {lead.body[0]}
          </Paragraph>
        </article>
        <div className="story-list">
          {columns
            .filter(story => story !== lead)
            .map(story => (
              <article key={story.slug} className="column-row">
                <Face name={story.by} size="medium" />
                <div>
                  <Paragraph className="is-quiet is-small">
                    {story.by === 'The Bell' ? 'The Bell’s view' : story.by}
                  </Paragraph>
                  <Headline story={story} size="is-27" titleAs="h2" />
                </div>
              </article>
            ))}
        </div>
      </div>
      <div className="section-top block-gap">
        <section aria-label="Letters">
          <RuledHead more={{ to: '/opinion/letters', text: 'Write to us' }}>
            Letters
          </RuledHead>
          <div className="letters">
            {LETTERS.map(letter => (
              <figure key={letter.name}>
                <blockquote className="read">{letter.text}</blockquote>
                <figcaption>
                  <strong>{letter.name}</strong>, {letter.street}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
        <Poll />
      </div>
    </div>
  );
}
