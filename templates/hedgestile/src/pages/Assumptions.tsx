import { useState } from 'react';
import { Button, Icon } from '@allxsmith/bestax-bulma';
import { say } from '../composites/Notice';
import { NumbersDialog, type Figure } from '../composites/NumbersDialog';
import { PageHead } from '../composites/PageHead';
import { Sheet } from '../composites/Sheet';
import { useTitle } from '../composites/useTitle';
import {
  AGE,
  choose,
  give,
  inWords,
  money,
  percent,
  PERSON,
  RANGES,
  resultOf,
  startOver,
  STUDENT,
  usePlan,
  type Givens,
} from '../plan';

const STEPS = (lastTo: number) => [
  `We start from today’s figures and go month by month to ${lastTo}.`,
  'Each month draws its own luck, good or bad, around the average return.',
  'Money goes in until work stops, then comes out.',
  'We do that a thousand times and count how many still have money at the end.',
  'Change the plan and the same thousand runs of luck are used again.',
];

export function Assumptions() {
  useTitle('What we assume');
  const { plan, givens, isChanged } = usePlan();
  const [isEditing, setIsEditing] = useState(false);
  const { returns } = plan;
  const { swing } = givens;
  const figure = (
    name: keyof typeof RANGES,
    label: string,
    unit: Figure['unit'],
    value: number
  ): Figure => ({ name, label, unit, value, ...RANGES[name] });
  const rows = [
    {
      name: 'The average return on investments',
      value: `${percent(returns)} a year`,
      text:
        swing > 0
          ? 'After prices rise. Some years are far better or far worse, so the middle run earns less.'
          : 'After prices rise, and the same every year.',
    },
    {
      name: 'How much it swings',
      value: `${percent(swing)} a year`,
      text: `About two years in three land between ${percent(returns - swing)} and ${percent(returns + swing)}.`,
    },
    {
      name: 'The house and college funds',
      value: `${percent(givens.calmReturns)} a year`,
      text: `Kept somewhere calmer, swinging ${percent(givens.calmSwing)}.`,
    },
    {
      name: 'A pension',
      value: `${money(givens.pension)} a month from ${givens.pensionAt}`,
      text: 'Invented, and the same every year.',
    },
    {
      name: 'Pay and spending',
      value: 'Flat in today’s money',
      text: 'No raises, no surprises, no tax after work stops.',
    },
    {
      name: 'College',
      value: `${money(givens.tuition)} a year for ${inWords(STUDENT.years)} years`,
      text: `From September ${STUDENT.starts}.`,
    },
    {
      name: 'How long the money has to last',
      value: `To ${givens.lastTo}`,
      text: `For ${PERSON.name}, who turns ${AGE} this year.`,
    },
  ];
  return (
    <div className="page">
      <PageHead
        title="What we assume"
        text="Change any of these and every page follows. They’re made up for a demo. None of them is a forecast, a real rate or advice."
      />
      <div className="halves is-uneven">
        <Sheet isFlush>
          <ul className="assumed">
            {rows.map(({ name, value, text }) => (
              <li key={name}>
                <span>
                  <strong>{name}</strong>
                  <span className="is-quiet">{text}</span>
                </span>
                <strong>{value}</strong>
              </li>
            ))}
          </ul>
          <div className="assumed-foot">
            <Button color="primary" onClick={() => setIsEditing(true)}>
              <Icon name="pen" />
              <span>Change them</span>
            </Button>
            <Button
              onClick={() => {
                startOver();
                say(
                  isChanged
                    ? 'Everything is as the demo opened with it.'
                    : 'Nothing has been changed yet.'
                );
              }}
            >
              <Icon name="rotate-left" />
              <span>Start the demo over</span>
            </Button>
          </div>
        </Sheet>
        <Sheet title="How a run works">
          <ol className="steps-list">
            {STEPS(givens.lastTo).map((text, index) => (
              <li key={text}>
                <span className="glyph" aria-hidden="true">
                  {index + 1}
                </span>
                <span>{text}</span>
              </li>
            ))}
          </ol>
          <p className="sheet-foot is-quiet">
            “{resultOf(plan, givens).lasts} of 100” counts our own runs. It
            isn’t the chance of anything in real life.
          </p>
        </Sheet>
      </div>
      <NumbersDialog
        title="What we assume"
        figures={[
          figure('returns', 'Average return a year', 'percent', returns),
          figure('swing', 'How much it swings', 'percent', swing),
          figure(
            'calmReturns',
            'House and college funds',
            'percent',
            givens.calmReturns
          ),
          figure(
            'calmSwing',
            'How much they swing',
            'percent',
            givens.calmSwing
          ),
          figure('pension', 'A pension, a month', 'money', givens.pension),
          figure(
            'pensionAt',
            'The age it starts at',
            'count',
            givens.pensionAt
          ),
          figure('tuition', 'A year of college', 'money', givens.tuition),
          figure('lastTo', 'Money has to last to', 'count', givens.lastTo),
        ]}
        note="They’re made up, so any figure will do."
        isOpen={isEditing}
        onSave={({ returns: middle, ...rest }) => {
          choose({ returns: middle });
          give(rest as Partial<Givens>);
          setIsEditing(false);
          say('Saved, and every page follows.');
        }}
        onClose={() => setIsEditing(false)}
      />
    </div>
  );
}
