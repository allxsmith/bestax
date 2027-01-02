import { useEffect } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router';
import {
  Button,
  DescriptionList,
  Icon,
  Paragraph,
  SegmentedControl,
  StatusRegion,
  Title,
} from '@allxsmith/bestax-bulma';
import { date, due, md, team } from '../blocks/skelderby-world';
import { KeyPicker } from '../composites/KeyPicker.tsx';
import { Mobile } from '../composites/Mobile.tsx';
import { partsOf, type Part } from '../composites/parts.ts';
import { PieceIcon } from '../composites/Piece.tsx';
import { sayIt, useSaid, useTitle } from '../composites/hooks.ts';
import { useFobwick } from '../fobwick.tsx';
import {
  countOf,
  findingOf,
  inside,
  oftenOf,
  pageOf,
  things,
  when,
  type Progress,
} from '../keys.ts';
import type { Key } from '../keyStore.ts';
import { AllKeys } from './AllKeys.tsx';
import { NotFound } from './NotFound.tsx';

type Show = 'on' | 'off' | 'after';

/** The headline, the line under it, and the list's name, for each way to look at a key. */
function wordsFor(key: Key, show: Show, { moved, isOff }: Progress) {
  const count = countOf(key, moved);
  // Something nobody would miss can still hang there when nothing counts.
  const hasIdle = !count && moved.length < key.uses.length;
  if (show === 'after')
    return {
      title: `The ${isOff ? inside(key.name) : 'old key'} is off, and nothing fell`,
      text: isOff
        ? 'Each piece was moved to the new key first, one at a time.'
        : 'Each piece moves to a new key first, one at a time. Then the old one can go.',
      list: 'What moved',
    };
  if (show === 'off')
    return {
      title: `${things(count)} ${hasIdle ? 'anyone would miss fell' : `${count > 1 ? 'are' : 'is'} on the floor`}`,
      text: 'This is what would happen if you turned it off this minute. Nothing has really been turned off.',
      list: moved.length ? 'What happened to each' : 'What fell',
    };
  return {
    title: `Turn off the ${inside(key.name)} and ${inside(things(count))} ${count > 1 ? 'stop' : 'stops'}`,
    text: count
      ? `${findingOf(key).title}. It has to go, but not before what hangs from it has somewhere else to hang.`
      : hasIdle
        ? 'Nothing anyone would miss hangs from it any more. Move or retire the rest, and it can go.'
        : 'Everything hangs from the new key now. After a quiet day, this one can go.',
    list: 'What hangs from it',
  };
}

/** What becomes of a use, in a few words, or nothing while it just hangs there. */
function fateOf({ isIdle, isUnknown }: Part, show: Show, hasMoved: boolean) {
  if (hasMoved) return 'On the new key';
  if (show !== 'off') return undefined;
  if (isIdle) return 'Stops, unnoticed';
  return isUnknown ? 'Stops, we think' : 'Stops';
}

/** Everything the drawing shows, in words. */
function Hanging({
  parts,
  show,
  moved,
}: {
  parts: Part[];
  show: Show;
  moved: string[];
}) {
  return (
    <ol className="hanging">
      {parts.map(part => {
        const hasMoved = moved.includes(part.use.id);
        const fate = fateOf(part, show, hasMoved);
        const hasFallen = show === 'off' && !hasMoved;
        return (
          <li key={part.use.id} id={part.use.id} tabIndex={-1}>
            <div className="hanging-use">
              <PieceIcon cut={part} hasFallen={hasFallen} />
              <div>
                <Title as="h3" className="heading-3">
                  {part.use.name}
                </Title>
                <Paragraph className="is-quiet">
                  {oftenOf(part.use)}. Last used {when(part.use.lastUsed)}
                </Paragraph>
              </div>
              {fate && (
                <p
                  className={
                    hasFallen && !part.isIdle
                      ? 'hanging-fate is-stopped'
                      : 'hanging-fate'
                  }
                >
                  {fate}
                </p>
              )}
            </div>
            {part.below.length > 0 && (
              <ul>
                {part.below.map(({ effect, ...cut }) => (
                  <li key={cut.n}>
                    <PieceIcon cut={cut} hasFallen={hasFallen} />
                    <span>{effect.name}</span>
                    <span className="is-quiet">{effect.who}</span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** The label on the wall: where the key was found, whose it is, and what to do. */
function WallLabel({
  hangs,
  progress,
  isFalling,
}: {
  hangs: Key;
  progress: Progress;
  isFalling: boolean;
}) {
  const found = findingOf(hangs);
  const { done, isOff, isFinished } = progress;
  const facts: [string, string][] = [
    ['Ends in', `“${hangs.word}”`],
    ['Found', hangs.where],
    ...(hangs.place ? [['Exactly', hangs.place] as [string, string]] : []),
    ['Seen by', `${hangs.had} people`],
    ['Owner', `${hangs.owner}, ${team(hangs.team).name}`],
    ['Made', `${md(date(hangs.made))}, ${hangs.made.slice(0, 4)}`],
    ['Finding', `${found.id}, due ${md(due(found))}`],
  ];
  return (
    <div className="wall-label">
      <Title as="h2" className="heading-2">
        {hangs.name}
      </Title>
      <Paragraph className="is-quiet">{hangs.opens}</Paragraph>
      <DescriptionList orientation="horizontal" hasDividers className="facts">
        {facts.map(([label, value]) => (
          <DescriptionList.Item key={label} label={label} value={value} />
        ))}
      </DescriptionList>
      <Button
        as={Link}
        to={`/replace/${hangs.id}`}
        color="primary"
        isFullwidth
        className="big-button"
      >
        <span>
          {isFinished
            ? 'See how it was replaced'
            : done
              ? 'Carry on replacing it'
              : 'Replace it safely'}
        </span>
        <Icon name="arrow-right" />
      </Button>
      {!isOff && (
        <Paragraph className="wall-hurry">
          If someone else may be using it, don’t wait for the swap. Turn it off
          now and accept{' '}
          {isFalling ? 'what falls' : <Link to="?show=off">what falls</Link>}.
        </Paragraph>
      )}
    </div>
  );
}

const SHOWS: [Show, string][] = [
  ['on', 'As it is'],
  ['off', 'Off now'],
  ['after', 'After the swap'],
];

function KeyPage({ hangs }: { hangs: Key }) {
  const { keys, progress: progressOfKey } = useFobwick();
  const [params, setParams] = useSearchParams();
  const progress = progressOfKey(hangs);
  const asked = params.get('show');
  // Once the old key is off, there's only one way to look at it.
  const show: Show = progress.isOff
    ? 'after'
    : asked === 'off' || asked === 'after'
      ? asked
      : 'on';
  const moved =
    show === 'after' ? hangs.uses.map(({ id }) => id) : progress.moved;
  const { title, text, list } = wordsFor(hangs, show, progress);
  useTitle(hangs.name);
  const said = useSaid(`${title}.`);

  // A use found in the search gets the focus, but not as the page first opens.
  const { hash, key: visit } = useLocation();
  useEffect(() => {
    if (hash && visit !== 'default')
      document.getElementById(hash.slice(1))?.focus({ preventScroll: true });
  }, [hash, visit]);

  const unknown = hangs.uses.find(({ isUnknown }) => isUnknown);
  const drawing = { hangs, moved, isOff: show !== 'on' };
  return (
    <>
      <KeyPicker current={hangs.id} to={({ id }) => pageOf(id, keys)} />
      <div className="wrap key-head">
        <div>
          <Title as="h1" className="heading-1">
            {title}
          </Title>
          <Paragraph className="lead">{text}</Paragraph>
        </div>
        {!progress.isOff && (
          <SegmentedControl
            aria-label="What to show"
            color="primary"
            className="shows"
            hasAddons
            value={show}
            onChange={next =>
              setParams(next === 'on' ? {} : { show: next }, {
                preventScrollReset: true,
                replace: true,
              })
            }
          >
            {SHOWS.map(([value, name]) => (
              <SegmentedControl.Segment key={value} value={value}>
                {name}
              </SegmentedControl.Segment>
            ))}
          </SegmentedControl>
        )}
      </div>
      <StatusRegion items={said} describe={sayIt} />
      <div className="stage">
        <div className="stage-wide">
          <Mobile {...drawing} kind="wide" />
        </div>
        <div className="stage-phone">
          <Mobile {...drawing} kind="phone" />
        </div>
      </div>
      <div className="wrap key-words">
        <section>
          <Title as="h2" className="heading-2">
            {list}
          </Title>
          <Hanging parts={partsOf(hangs)} show={show} moved={moved} />
        </section>
        <section>
          <WallLabel
            hangs={hangs}
            progress={progress}
            isFalling={show === 'off'}
          />
          <Paragraph className="is-quiet wall-note">
            {unknown
              ? `The piece with a question mark used this key ${inside(oftenOf(unknown))} and nobody knows what it is. There may be more like it.`
              : 'This is everything seen using it in 90 days. Something that runs once a year wouldn’t show up.'}
          </Paragraph>
        </section>
      </div>
    </>
  );
}

/** One key, what hangs from it, and what would happen without it. */
export function OneKey() {
  const { id } = useParams();
  const { keys } = useFobwick();
  // With no keys there's nothing to hang, which the wall of them says.
  if (!id && !keys.length) return <AllKeys />;
  const hangs = id ? keys.find(key => key.id === id) : keys[0];
  return hangs ? <KeyPage key={hangs.id} hangs={hangs} /> : <NotFound />;
}
