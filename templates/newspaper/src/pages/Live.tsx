import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import {
  Button,
  DescriptionList,
  Icon,
  Paragraph,
  SegmentedControl,
  Title,
} from '@allxsmith/bestax-bulma';
import { Art } from '../composites/Art';
import { Byline } from '../composites/Face';
import { useTitle } from '../composites/hooks';
import { Kicker } from '../composites/Story';
import { CopyLink, FollowButton } from '../composites/StoryTools';
import { HELD, UPDATES, updateId, type Update } from '../data/live';
import { clock, TODAY } from '../data/paper';

const IN_SHORT = [
  'The bridge closed at 5:19 pm, on the second try.',
  'A teaspoon in the gears stopped the first one.',
  'The 24 and the 31 run their old routes from Friday.',
];
const FACTS = [
  ['Built', '1911'],
  ['Shut', 'April 25, 2025'],
  ['Length', '198 ft'],
  ['Turns in', '2 min 40 s'],
  ['Repair', '$6.4 million'],
];
/** How many updates the page opens with, and adds at a time. */
const PAGE = 6;

function UpdateView({ update }: { update: Update }) {
  const id = updateId(update);
  const time = clock(update.time);
  return (
    <li id={id} className="live-update" tabIndex={-1}>
      <time dateTime={`${TODAY}T${update.time}`} className="hd is-20">
        {time}
      </time>
      <div>
        {update.title && (
          <Title as="h2" className="hd is-30" mb="2">
            {update.title}
          </Title>
        )}
        <Paragraph className="read">{update.text}</Paragraph>
        {update.art && <Art art={update.art} className="is-wide" isDescribed />}
        <div className="live-foot">
          <span>{update.by}</span>
          <CopyLink
            isSmall
            to={`/live/bridge-day#${id}`}
            name={`the ${time} update`}
          />
        </div>
      </div>
    </li>
  );
}

/** A story as it happens: the newest line first, with the new ones held back. */
export function Live() {
  useTitle('Bridge day, as it happened');
  const { hash } = useLocation();
  // Another update's link starts the page over, down as far as that one.
  // Any other link down the page, such as the one past the menu, leaves it be.
  const [linked, setLinked] = useState(hash);
  if (hash !== linked && UPDATES.some(each => `#${updateId(each)}` === hash))
    setLinked(hash);
  return <LivePage key={linked} hash={linked} />;
}

function LivePage({ hash }: { hash: string }) {
  // A link to an update opens the page far enough down, and up, to show it.
  const linked = UPDATES.findIndex(update => `#${updateId(update)}` === hash);
  const [kept, setKept] = useState(linked >= 0 && linked < HELD ? 0 : HELD);
  const [count, setCount] = useState(Math.max(PAGE, linked + 1 - HELD));
  const [only, setOnly] = useState('all');
  const goToRef = useRef('');

  // What a button brought in takes the focus, since the button may be gone.
  useEffect(() => {
    if (!goToRef.current) return;
    document.getElementById(goToRef.current)?.focus();
    goToRef.current = '';
  });

  const arrived = UPDATES.slice(kept);
  const keyOnes = arrived.filter(update => update.isKey);
  const list = only === 'key' ? keyOnes : arrived.slice(0, count);
  const earlier = only === 'key' ? 0 : arrived.length - list.length;

  return (
    <>
      <div className="soft-band">
        <div className="page-width live-head">
          <div>
            <Kicker isLive>
              Updated {clock((arrived[0] ?? UPDATES[0]!).time)}
            </Kicker>
            <Title as="h1" className="hd is-live" mb="0">
              Bridge day, as it happened
            </Title>
            <ul className="ticks read">
              {IN_SHORT.map(line => (
                <li key={line}>
                  <Icon name="check" size="small" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
          <Art art="swing-bridge:across" className="is-wide" isDescribed />
        </div>
      </div>
      <div className="page-width page-body">
        <div className="with-aside">
          <div>
            <div className="live-tools">
              <SegmentedControl
                aria-label="Updates"
                color="primary"
                value={only}
                onChange={setOnly}
              >
                <SegmentedControl.Segment value="all">
                  All {arrived.length}
                </SegmentedControl.Segment>
                <SegmentedControl.Segment value="key">
                  Key moments
                </SegmentedControl.Segment>
              </SegmentedControl>
              <FollowButton id="breaking" isPrimary>
                Ring me for big news
              </FollowButton>
            </div>
            <div role="status">
              {kept > 0 && (
                <Button
                  className="held"
                  isFullwidth
                  onClick={() => {
                    goToRef.current = updateId(UPDATES[0]!);
                    setKept(0);
                    setCount(count + kept);
                  }}
                >
                  Show {kept} new updates
                </Button>
              )}
            </div>
            <ol className="live-list" role="list">
              {list.map(update => (
                <UpdateView key={update.time} update={update} />
              ))}
            </ol>
            {earlier > 0 && (
              <Button
                isFullwidth
                onClick={() => {
                  const next = arrived[list.length];
                  if (next) goToRef.current = updateId(next);
                  setCount(count + PAGE);
                }}
              >
                Show earlier updates
              </Button>
            )}
          </div>
          <aside className="aside-stack">
            <section aria-labelledby="in-short">
              <Title as="h2" className="hd is-24" id="in-short" mb="3">
                The bridge in short
              </Title>
              <DescriptionList hasDividers className="facts">
                {FACTS.map(([label, value]) => (
                  <DescriptionList.Item
                    key={label}
                    label={label}
                    value={value}
                  />
                ))}
              </DescriptionList>
            </section>
            <section aria-labelledby="writing">
              <Title as="h2" className="hd is-24" id="writing" mb="3">
                Writing this page
              </Title>
              <div className="bylines">
                <Byline name="Nerys Ablewhite" />
                <Byline name="Tobin Marchwood" />
              </div>
            </section>
          </aside>
        </div>
      </div>
    </>
  );
}
