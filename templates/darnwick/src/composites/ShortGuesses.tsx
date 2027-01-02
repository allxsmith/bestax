import { useState } from 'react';
import {
  Paragraph,
  SegmentedControl,
  classNames,
} from '@allxsmith/bestax-bulma';
import { sum } from '../blocks/skelderby-world';
import { lateOf, plan } from '../data/plan';
import { Panel } from './Panel';
import { useDesk } from './desk';

const TIMES = [
  { times: '1', name: 'As guessed' },
  { times: '1.1', name: 'A tenth longer' },
  { times: '1.25', name: 'A quarter' },
  { times: '1.5', name: 'Half again' },
];

/** Which fixes would run late if they took longer than the teams think. */
export function ShortGuesses() {
  const { desk, hours, history, jobs } = useDesk();
  const [times, setTimes] = useState('1');
  const late = new Set(
    lateOf(plan(desk, hours, { slack: Number(times) })).map(job => job.fix.id)
  );
  const taken =
    sum(history.fixes.map(fix => fix.took)) /
    sum(history.fixes.map(fix => fix.guess));
  return (
    <Panel
      title="If the guesses are short"
      lead="Hours are a guess, so the dates are too."
    >
      <SegmentedControl
        aria-label="How long fixes really take"
        value={times}
        onChange={setTimes}
        color="primary"
        className="times"
        mb="5"
      >
        {TIMES.map(one => (
          <SegmentedControl.Segment key={one.times} value={one.times}>
            {one.name}
          </SegmentedControl.Segment>
        ))}
      </SegmentedControl>
      <ul className="chips" aria-label="Fixes, and which would run late">
        {jobs.map(({ fix: { id } }) => (
          <li key={id} className={classNames({ 'is-late': late.has(id) })}>
            {id}
            {late.has(id) && <span className="is-sr-only"> late</span>}
          </li>
        ))}
      </ul>
      <Paragraph role="status">
        <strong>
          {late.size} of {jobs.length} late.
        </strong>{' '}
        {times === '1'
          ? 'This is the plan above.'
          : history.fixes.length > 0 &&
            `Fixes here have taken ${taken.toFixed(2)} times their guess on average.`}
      </Paragraph>
    </Panel>
  );
}
