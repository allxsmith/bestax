import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  Paragraph,
  Span,
  Switch,
  Timeline,
  Title,
} from '@allxsmith/bestax-bulma';
import { clock, TODAY } from '../data/paper';
import {
  BRIDGE,
  CORRECTION,
  LAST_READ,
  LATEST,
  VERSIONS,
  passagesOf,
  storiesOf,
  type Passage,
} from '../data/stories';
import { Art } from './Art';
import { Byline } from './Face';
import { useTitle } from './hooks';
import { Kicker, RuledHead, StoryRow } from './Story';
import { StoryTools } from './StoryTools';

const PATH = `/stories/${BRIDGE}`;
const pathOfVersion = (number: number) =>
  number === LATEST ? PATH : `${PATH}?version=${number}`;

/** What's new since the reader was last here, marked. */
function New({ text }: { text: string }) {
  return (
    <mark className="is-new">
      <Span visibility="sr-only">New: </Span>
      {text}
    </mark>
  );
}

function PassageView({
  passage: { kind, text, art },
  isNew,
}: {
  passage: Passage;
  isNew: boolean;
}) {
  if (kind === 'heading')
    return (
      <Title as="h2" className="hd is-30" mb="0">
        {text}
      </Title>
    );
  if (kind === 'picture' && art)
    return (
      <figure className="story-art">
        <Art art={art} className="is-wide" isDescribed />
        <figcaption>{text} Drawing for The Bell</figcaption>
      </figure>
    );
  return (
    <Paragraph className="read">{isNew ? <New text={text} /> : text}</Paragraph>
  );
}

/** Every version the story has had, the newest first, each open to read. */
function Changes({ shown }: { shown: number }) {
  return (
    <section aria-labelledby="changes">
      <Title as="h2" className="hd is-24" id="changes" mb="4">
        How this story changed
      </Title>
      <Timeline titleAs="h3" className="feed">
        {[...VERSIONS].reverse().map(version => (
          <Timeline.Item
            key={version.number}
            time={clock(version.time)}
            dateTime={`${TODAY}T${version.time}`}
          >
            <Paragraph>{version.change}</Paragraph>
            {version.number === shown ? (
              <Paragraph className="is-quiet is-small">
                You’re reading it
              </Paragraph>
            ) : (
              <Link
                to={pathOfVersion(version.number)}
                className="plain-link is-small"
                aria-label={`Read this version, from ${clock(version.time)}`}
              >
                Read this version
              </Link>
            )}
          </Timeline.Item>
        ))}
      </Timeline>
      <Paragraph className="correction">
        <strong>Correction, {clock(CORRECTION.time)}.</strong> {CORRECTION.text}
      </Paragraph>
    </section>
  );
}

/**
 * The story of the day, which was written again each time the day turned. The
 * latest marks what's new since the reader was last here, and `?version=`
 * opens an older one under a bar that says so.
 */
export function BridgeStory() {
  const [params] = useSearchParams();
  const [isMarked, setIsMarked] = useState(true);
  const asked = Number(params.get('version'));
  const version =
    VERSIONS.find(each => each.number === asked) ?? VERSIONS[LATEST - 1]!;
  const isLatest = version.number === LATEST;
  useTitle(
    isLatest
      ? version.title
      : `${version.title} (as it stood at ${clock(version.time)})`
  );
  return (
    <>
      {!isLatest && (
        <div className="day-head is-past">
          <div className="page-width day-head-row">
            <div>
              <Paragraph className="day-title">
                The story as it stood at {clock(version.time)}
              </Paragraph>
              <Paragraph className="day-note">
                It has been written again since.
              </Paragraph>
            </div>
            <Link to={PATH} className="plain-link">
              Read the latest
            </Link>
          </div>
        </div>
      )}
      <article className="page-width page-body">
        <header className="story-head">
          <Kicker isLive={isLatest}>
            <Link to="/sections/harbor">Harbor</Link>
          </Kicker>
          <Title as="h1" className="hd is-story" mb="0">
            {version.title}
          </Title>
          <Paragraph className="read is-story-dek">{version.dek}</Paragraph>
        </header>
        <div className="story-bar">
          <Byline
            name="Nerys Ablewhite"
            note={`Harbor reporter. ${isLatest ? 'Updated' : 'Written'} ${clock(version.time)}`}
          />
          <StoryTools
            slug={BRIDGE}
            title={version.title}
            path={pathOfVersion(version.number)}
          />
        </div>
        <figure className="story-art">
          <Art art={version.art} className="is-banner" isDescribed />
          <figcaption>{version.caption} Drawing for The Bell</figcaption>
        </figure>
        <div className="with-aside is-story-body">
          <div className="story-words">
            {isLatest && (
              <div className="since">
                <Paragraph>
                  {isMarked ? (
                    <>
                      You last read this at {clock(LAST_READ.time)}.{' '}
                      <mark className="is-new">
                        What’s new since is marked.
                      </mark>
                    </>
                  ) : (
                    'Showing the story with no marks.'
                  )}
                </Paragraph>
                <Switch
                  isRounded
                  color="primary"
                  checked={isMarked}
                  onChange={event => setIsMarked(event.target.checked)}
                >
                  Mark what’s new
                </Switch>
              </div>
            )}
            {passagesOf(version.number).map(passage => (
              <PassageView
                key={passage.text}
                passage={passage}
                isNew={isLatest && isMarked && passage.from > LAST_READ.version}
              />
            ))}
          </div>
          <aside className="aside-stack">
            <Changes shown={version.number} />
            <section aria-label="More on the bridge">
              <RuledHead
                more={{ to: '/live/bridge-day', text: 'The live page' }}
              >
                More on the bridge
              </RuledHead>
              <div className="story-list is-narrow">
                {storiesOf([
                  'the-ferryman-ties-up',
                  'how-a-swing-bridge-turns',
                  'two-years-without-a-bridge',
                ]).map(story => (
                  <StoryRow key={story.slug} story={story} size="is-21" />
                ))}
              </div>
            </section>
          </aside>
        </div>
      </article>
    </>
  );
}
