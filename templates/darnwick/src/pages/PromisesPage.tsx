import { useId } from 'react';
import {
  Box,
  Button,
  Container,
  Icon,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  COMPANY,
  SEVERITIES,
  low,
  s,
  sum,
  type Severity,
} from '../blocks/skelderby-world';
import { Panel } from '../composites/Panel';
import { Stepper } from '../composites/Stepper';
import { Swatch } from '../composites/Stitches';
import { useDesk } from '../composites/desk';
import { useTitle } from '../composites/hooks';
import { LONGEST, lateOf, plan } from '../data/plan';
import { lateInWords } from '../data/write';

const WHY: Record<Severity, string> = {
  Urgent: 'Someone could use it today, and it touches people or money.',
  High: 'One more mistake and it’s urgent.',
  Medium: 'It would take an odd set of things to matter.',
  Low: 'Tidying. Worth doing, not worth rushing.',
};

export function PromisesPage() {
  useTitle('Promises');
  const {
    desk,
    hours,
    jobs,
    history,
    usualPromises,
    setPromise,
    putPromisesBack,
  } = useDesk();
  const { promises, fixes } = desk;
  const headId = useId();
  const isChanged = SEVERITIES.some(
    one => promises[one] !== usualPromises[one]
  );
  const late = lateOf(jobs).map(job => job.fix.id);
  const bySeverity = lateOf(plan(desk, hours, { order: 'severity' })).map(
    job => job.fix.id
  );
  const isSame =
    late.length === bySeverity.length &&
    late.every(id => bySeverity.includes(id));
  const weeks = history.weeks.length;
  const aWeek = weeks && Math.round(sum(history.found) / weeks);

  const unknown = [
    {
      name: 'How long a fix takes',
      text: 'Hours are the team’s guess. They’ve run over before, and the plan shows what that would do.',
    },
    {
      name: 'What turns up tomorrow',
      text: `New findings aren’t in it.${weeks ? ` The last ${low(weeks)} ${s(weeks, 'week')} brought about ${low(aWeek)} a week.` : ''}`,
    },
    {
      name: 'Who’s away',
      text: 'It reads the hours you set. Set fewer for a holiday week.',
    },
    {
      name: 'What nobody has checked',
      text: 'No finding for a service doesn’t mean nothing is wrong with it.',
    },
  ];
  const order = [
    {
      name: 'Soonest due goes first',
      text: isSame
        ? late.length === 0
          ? 'With the most severe first, nothing would run late either.'
          : `With the most severe first, the same ${low(late.length)} would run late.`
        : `With the most severe first, it would be: ${lateInWords(bySeverity.length).toLowerCase()}.`,
    },
    {
      name: 'One fix at a time',
      text: 'A team finishes one before it starts the next.',
    },
    {
      name: 'Lent hours stay lent',
      text: 'They count every week until you put them back.',
    },
    { name: 'A weekend due date', text: 'It means the Friday before.' },
  ];

  return (
    <Container className="page-width page-top">
      <Title as="h1" id={headId} tabIndex={-1} mb="4">
        How long we give ourselves
      </Title>
      <div className="promises-lead">
        <Paragraph className="is-quiet page-lead">
          {COMPANY.short}’s own rule, set by its teams in January. It comes from
          no outside standard.
        </Paragraph>
        {isChanged && (
          <div className="promises-changed">
            <Paragraph mb="0">{lateInWords(late.length)} now.</Paragraph>
            <Button
              onClick={() => {
                putPromisesBack();
                document.getElementById(headId)?.focus({ preventScroll: true });
              }}
            >
              <Icon name="rotate-left" />
              <span>Put them back</span>
            </Button>
          </div>
        )}
      </div>
      <div className="promises">
        {SEVERITIES.map(severity => (
          <Box key={severity} mb="0">
            <h2 className="with-mark promise-name">
              <Swatch severity={severity} size={34} />
              {severity}
            </h2>
            <Stepper
              className="is-wide"
              label={`${severity}, days to fix it in`}
              less={`One day less for ${severity}`}
              more={`One day more for ${severity}`}
              value={promises[severity]}
              text={`${promises[severity]} ${s(promises[severity], 'day')}`}
              min={1}
              max={LONGEST}
              onChange={days => setPromise(severity, days)}
            />
            <Paragraph mb="3">{WHY[severity]}</Paragraph>
            <Paragraph className="is-quiet">
              {fixes.filter(fix => fix.severity === severity).length} open
            </Paragraph>
          </Box>
        ))}
      </div>
      <div className="pair is-even-top">
        <Panel title="What the plan can’t know">
          <Notes of={unknown} />
        </Panel>
        <Panel title="How it puts them in order">
          <Notes of={order} />
        </Panel>
      </div>
    </Container>
  );
}

const Notes = ({ of }: { of: { name: string; text: string }[] }) => (
  <ul className="lines">
    {of.map(({ name, text }) => (
      <li key={name}>
        <strong>{name}</strong>
        <span className="is-quiet">{text}</span>
      </li>
    ))}
  </ul>
);
