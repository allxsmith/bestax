import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { Button, Icon, Paragraph, Title } from '@allxsmith/bestax-bulma';
import { Art } from '../composites/Art';
import { FerryBars } from '../composites/Charts';
import { useTitle } from '../composites/hooks';
import {
  Headline,
  Kicker,
  RuledHead,
  StoryCard,
  StoryRow,
} from '../composites/Story';
import { FollowButton } from '../composites/StoryTools';
import {
  HARBOR_NOW,
  SECTIONS,
  ranIn,
  sectionOf,
  when,
  type Section,
} from '../data/paper';
import {
  BRIDGE,
  CHARTS_PATH,
  STORIES,
  inSection,
  storyOf,
} from '../data/stories';
import { NotFound } from './NotFound';

const SHOWN = 3;

function HarborNow() {
  return (
    <dl className="harbor-now">
      {HARBOR_NOW.map(({ label, value, icon }) => (
        <div key={label}>
          <Icon name={icon} />
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function SectionFront({ section }: { section: Section }) {
  useTitle(section.name);
  const [count, setCount] = useState(SHOWN);
  const listRef = useRef<HTMLDivElement>(null);
  const countRef = useRef(count);
  // The button goes with the last of them, so the keyboard goes to the first
  // story it brought in.
  useEffect(() => {
    if (countRef.current === count) return;
    listRef.current?.children[countRef.current]?.querySelector('a')?.focus();
    countRef.current = count;
  }, [count]);
  const isHarbor = section.id === 'harbor';
  const stories = inSection(section.id).filter(
    story => !(isHarbor && story.path)
  );
  const [lead, second, ...rest] = stories;
  // A section with little of its own goes on to the rest of the paper's.
  const elsewhere = STORIES.filter(
    story => story.section !== section.id && story.section !== 'opinion'
  ).slice(0, 4);
  return (
    <div className="page-width page-body">
      <header className="section-head">
        <div>
          <Title as="h1" className="hd is-section" mb="0">
            {section.name}
          </Title>
          <Paragraph className="read is-18 is-quiet">{section.line}</Paragraph>
        </div>
        <FollowButton id={section.id}>{`Follow ${section.name}`}</FollowButton>
      </header>
      {isHarbor && <HarborNow />}
      <div className="section-top">
        {lead && (
          <article className="story-card">
            <Art art={lead.art} className="is-wide" />
            <Kicker isLive={lead.slug === BRIDGE}>{when(lead.posted)}</Kicker>
            <Headline story={lead} size="is-42" titleAs="h2" />
            {!isHarbor && (
              <Paragraph className="dek is-18">{lead.dek}</Paragraph>
            )}
          </article>
        )}
        {second && (
          <StoryCard
            story={second}
            kicker={when(second.posted)}
            size="is-32"
            titleAs="h2"
          />
        )}
      </div>
      <div className={`block-gap ${isHarbor ? 'with-aside' : ''}`}>
        <section aria-label={rest.length ? 'Earlier' : 'Elsewhere'}>
          <RuledHead>
            {rest.length ? 'Earlier' : 'Elsewhere in the paper'}
          </RuledHead>
          <div className="story-list" ref={listRef}>
            {(rest.length ? rest.slice(0, count) : elsewhere).map(story => (
              <StoryRow
                key={story.slug}
                story={story}
                kicker={
                  rest.length
                    ? when(story.posted)
                    : ranIn(sectionOf(story.section).name, story.posted)
                }
                hasDek
              >
                <Paragraph className="is-quiet is-small" mt="2">
                  {story.by}
                </Paragraph>
              </StoryRow>
            ))}
          </div>
          {rest.length > count && (
            <Button isFullwidth mt="4" onClick={() => setCount(count + SHOWN)}>
              Older stories
            </Button>
          )}
        </section>
        {isHarbor && (
          <section aria-label="In charts">
            <RuledHead>In charts</RuledHead>
            <FerryBars isSmall />
            <Title as="h3" className="hd is-24" mt="3" mb="0">
              <Link to={CHARTS_PATH}>
                {storyOf('two-years-without-a-bridge')?.title}
              </Link>
            </Title>
          </section>
        )}
      </div>
    </div>
  );
}

/** A section's front: its newest story, the one before, and the rest. */
export function SectionPage() {
  const { section: id } = useParams();
  const section = SECTIONS.find(each => each.id === id);
  return section ? (
    <SectionFront key={section.id} section={section} />
  ) : (
    <NotFound />
  );
}
