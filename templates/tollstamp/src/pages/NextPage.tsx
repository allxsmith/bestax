import { useEffect, useId, useRef, useState } from 'react';
import {
  Button,
  Buttons,
  Container,
  Dialog,
  EmptyState,
  Icon,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { ME, low, md, s, words } from '../blocks/skelderby-world';
import { Panel } from '../composites/Panel';
import { Passport } from '../composites/Passport';
import { useTitle } from '../composites/hooks';
import { useReleasing } from '../composites/releasing';
import {
  askedFor,
  checkOf,
  failed,
  headline,
  leadOf,
  missing,
  nameOf,
  stateOf,
  waived,
  clock,
} from '../data/passport';
import type { Release } from '../data/store';

/** The release on its way, and what it's waiting for. */
export function NextPage() {
  useTitle('Next release');
  const { checks, next, fresh } = useReleasing();
  if (!next)
    return (
      <Container className="page-width page-top">
        <EmptyState
          titleAs="h1"
          title="No release yet"
          description="A release’s passport shows here as soon as its first check is asked for."
          py="6"
        />
      </Container>
    );
  return (
    <Container className="page-width page-top">
      <Title as="h1" mb="4">
        {headline(checks, next)}
      </Title>
      <Paragraph className="is-quiet page-lead next-lead">
        {leadOf(checks, next)}
      </Paragraph>
      <Passport checks={checks} release={next} fresh={fresh} />
      <div className="pair">
        <Turn release={next} />
        <Waived release={next} />
      </div>
    </Container>
  );
}

/** What the visitor can do for it now. */
function Turn({ release }: { release: Release }) {
  const { checks, stamp, unstamp, send, startOver } = useReleasing();
  const headId = useId();
  const state = stateOf(checks, release);
  const empty = missing(checks, release);
  const mine = release.asked.find(
    one => one.who === ME.name && empty.some(({ id }) => id === one.check)
  );
  // A press takes its own button away, so the heading takes the focus.
  const act = (change: () => void) => () => {
    change();
    document.getElementById(headId)?.focus({ preventScroll: true });
  };
  const [isAsking, setAsking] = useState(false);
  // The question hands the focus back to "Send it", which is gone by then.
  const sentRef = useRef(false);
  useEffect(() => {
    if (state !== 'left' || !sentRef.current) return;
    sentRef.current = false;
    document.getElementById(headId)?.focus({ preventScroll: true });
  }, [state, headId]);
  const own = release.stamps.filter(
    one => one.by === ME.name && !one.isMachine && !one.waiver && !one.hasFailed
  );

  if (state === 'left')
    return (
      <Panel title="It’s on its way" id={headId}>
        <Paragraph className="panel-lead">
          {nameOf(release)} left {md(release.left!)} at {clock(release.left!)}.
        </Paragraph>
        <Paragraph className="is-quiet">
          Its stamps can’t be changed now, and its evidence is kept as it is.
        </Paragraph>
        {startOver && (
          <Buttons className="panel-buttons">
            <Button onClick={act(startOver)}>Start the demo over</Button>
          </Buttons>
        )}
      </Panel>
    );

  if (state === 'turned back')
    return (
      <Panel title="Turned back" id={headId}>
        {failed(release).map(one => (
          <Paragraph key={one.check} className="panel-lead">
            {checkOf(checks, one.check).name}: {one.says}
          </Paragraph>
        ))}
        <Paragraph className="is-quiet">
          The next release gets a passport of its own.
        </Paragraph>
      </Panel>
    );

  if (mine) {
    const check = checkOf(checks, mine.check);
    return (
      <Panel title="Waiting on you" id={headId}>
        <Paragraph className="panel-lead">{check.asks}</Paragraph>
        <Paragraph className="is-quiet">{mine.how}</Paragraph>
        <Buttons className="panel-buttons">
          <Button
            color="primary"
            onClick={act(() => {
              // One that didn't save may have left the question open.
              setAsking(false);
              stamp(release, mine);
            })}
          >
            <Icon name="stamp" />
            <span>I’ve tried it. Stamp it</span>
          </Button>
        </Buttons>
      </Panel>
    );
  }

  return (
    <Panel
      title={
        own.length
          ? 'You stamped it'
          : state === 'cleared'
            ? 'Ready when you are'
            : 'Waiting on somebody else'
      }
      id={headId}
    >
      {own.map(one => (
        <div key={one.check}>
          <Paragraph className="panel-lead">{one.says}.</Paragraph>
          <Paragraph className="is-quiet">
            {one.proof}. You can take the stamp back until it leaves.
          </Paragraph>
        </div>
      ))}
      {empty.map(({ id, name }) => (
        <Paragraph key={id} className="panel-lead">
          {name}: {askedFor(release, id)?.who ?? 'nobody was asked'}
        </Paragraph>
      ))}
      <Buttons className="panel-buttons">
        {state === 'cleared' && (
          <Button
            color="primary"
            onClick={event => {
              // Safari gives a clicked button no focus, and "Not yet" returns
              // it to where it was.
              event.currentTarget.focus();
              setAsking(true);
            }}
          >
            <Icon name="paper-plane" />
            <span>Send it</span>
          </Button>
        )}
        {own.map(one => (
          <Button
            key={one.check}
            onClick={act(() => unstamp(release, one.check))}
          >
            Take my stamp back
          </Button>
        ))}
      </Buttons>
      <Dialog
        isOpen={isAsking && state === 'cleared'}
        showCancel
        title={`Send ${nameOf(release)}?`}
        message={`It takes the place of ${release.replaces}, and nothing here calls it back. Its stamps can’t be changed after that.`}
        confirmText="Send it now"
        cancelText="Not yet"
        focusCancel
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false);
          sentRef.current = true;
          send(release);
        }}
      />
    </Panel>
  );
}

/** Each box that was let through, with the reason. */
function Waived({ release }: { release: Release }) {
  const { checks } = useReleasing();
  const list = waived(release);
  if (list.length === 0)
    return (
      <Panel title="No box was waived">
        <Paragraph className="is-quiet">
          Every check that has a stamp was done.
        </Paragraph>
      </Panel>
    );
  return (
    <Panel
      title={`${words(list.length)} ${s(list.length, 'box was', 'boxes were')} waived`}
    >
      {list.map(({ check, by, waiver }) => (
        <div key={check} className="waived-why">
          {list.length > 1 && <strong>{checkOf(checks, check).name}</strong>}
          <Paragraph className="panel-lead">{waiver.why}</Paragraph>
          <Paragraph className="is-quiet">
            {waiver.asked} asked, and {by} allowed it. It ends{' '}
            {md(waiver.ends).replace(' ', '\u00a0')}. {waiver.then}. A waived
            box counts toward the {low(checks.length)}.
          </Paragraph>
        </div>
      ))}
    </Panel>
  );
}
