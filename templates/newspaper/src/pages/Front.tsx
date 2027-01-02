import { Link, useSearchParams } from 'react-router';
import { Icon, Paragraph, Tag, Title } from '@allxsmith/bestax-bulma';
import { Art } from '../composites/Art';
import { BellAtSeven } from '../composites/BellAtSeven';
import { DayLine } from '../composites/DayLine';
import { Face } from '../composites/Face';
import { useTitle } from '../composites/hooks';
import {
  Headline,
  Kicker,
  RuledHead,
  StoryCard,
  StoryRow,
} from '../composites/Story';
import { UpdateFeed } from '../composites/UpdateFeed';
import { EDITIONS, NOW, frontAt, type Edition } from '../data/front';
import { clock } from '../data/paper';
import { BRIDGE, LATEST, pathOf, type Story } from '../data/stories';

function Lead({ edition, isNow }: { edition: Edition; isNow: boolean }) {
  const { version } = edition;
  const story = `/stories/${BRIDGE}`;
  // From an old front page the story opens as it stood then, too.
  const to =
    version.number === LATEST ? story : `${story}?version=${version.number}`;
  return (
    <article className="lead">
      <Link to={to} tabIndex={-1} aria-hidden="true">
        <Art art={version.art} className="is-wide" />
      </Link>
      <div className="lead-words">
        {isNow ? (
          <Kicker isLive>Harbor</Kicker>
        ) : (
          <Paragraph className="kicker">
            <Tag className="then-tag">As it stood at {clock(edition.time)}</Tag>
            Harbor
          </Paragraph>
        )}
        <Title as="h1" className="hd is-lead" mb="0">
          <Link to={to}>{version.title}</Link>
        </Title>
        <Paragraph className="read is-lead-dek">{version.dek}</Paragraph>
        <div className="lead-foot">
          <span>
            <strong>Nerys Ablewhite</strong>, {clock(version.time)}
          </span>
          <Link to={`${to}#changes`} className="plain-link">
            <Icon name="clock-rotate-left" size="small" />
            {version.number > 1
              ? `${version.name}. See what changed`
              : version.name}
          </Link>
        </div>
      </div>
    </article>
  );
}

function Weather({ edition, isNow }: { edition: Edition; isNow: boolean }) {
  return (
    <section aria-labelledby="weather">
      <Title as="h2" className="hd is-24" id="weather" mb="3">
        {isNow ? 'Weather' : `Weather at ${clock(edition.time)}`}
      </Title>
      <ul className="weather">
        {edition.weather.map(({ when, icon, temp, sky }) => (
          <li key={when}>
            <span className="is-quiet">{when}</span>
            <Icon name={icon} ariaLabel={sky} />
            <strong>{temp}</strong>
          </li>
        ))}
      </ul>
      <Paragraph className="is-quiet is-small">{edition.outlook}</Paragraph>
    </section>
  );
}

function OpinionCard({ story }: { story: Story }) {
  return (
    <article className="story-card">
      <Face name={story.by} />
      <Paragraph className="is-strong is-small" mt="3">
        {story.by === 'The Bell' ? 'The Bell’s view' : story.by}
      </Paragraph>
      <Headline story={story} size="is-24" />
      <Paragraph className="dek">{story.dek}</Paragraph>
    </article>
  );
}

/**
 * The front page, now or as it stood at an earlier hour of the day. The hour
 * is in the address, so a link or a reload opens the same page.
 */
export function Front() {
  const [params, setParams] = useSearchParams();
  const asked = params.get('at') ?? '';
  const found = EDITIONS.findIndex(edition => edition.id === asked);
  const at = found < 0 ? NOW : found;
  const edition = EDITIONS[at]!;
  const isNow = at === NOW;
  const page = frontAt(edition);
  useTitle(isNow ? undefined : `The front page at ${page.clock}`);

  const go = (next: number) => {
    const { id } = EDITIONS[next]!;
    setParams(id ? { at: id } : {}, {
      replace: true,
      preventScrollReset: true,
      flushSync: true,
    });
  };

  return (
    <>
      <DayLine at={at} onChange={go} />
      <div className="page-width page-body">
        <div className="with-aside">
          <Lead edition={edition} isNow={isNow} />
          <div className="aside-stack">
            <UpdateFeed updates={page.updates} isNow={isNow} />
            <Weather edition={edition} isNow={isNow} />
          </div>
        </div>

        <div className="three-up has-rule">
          {page.next.map(story => (
            <StoryCard key={story.slug} story={story} titleAs="h2" />
          ))}
        </div>

        <div className="with-aside block-gap">
          <section aria-label="Opinion">
            <RuledHead more={{ to: '/opinion', text: 'All opinion' }}>
              Opinion
            </RuledHead>
            <div className="three-up">
              {page.opinion.map(story => (
                <OpinionCard key={story.slug} story={story} />
              ))}
            </div>
          </section>
          <section aria-label="Most read">
            <RuledHead>Most read</RuledHead>
            <ol className="most-read">
              {page.mostRead.map(story => (
                <li key={story.slug}>
                  <Link to={pathOf(story)}>{story.title}</Link>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <section className="block-gap" aria-label="Around town">
          <RuledHead more={{ to: '/sections/town', text: 'All of Town' }}>
            Around town
          </RuledHead>
          <div className="around is-wide-only">
            {page.around.map(story => (
              <StoryCard
                key={story.slug}
                story={story}
                size="is-22"
                hasDek={false}
              />
            ))}
          </div>
          <div className="story-list is-phone">
            {page.around.map(story => (
              <StoryRow key={story.slug} story={story} size="is-21" />
            ))}
          </div>
        </section>

        <BellAtSeven />
      </div>
    </>
  );
}
