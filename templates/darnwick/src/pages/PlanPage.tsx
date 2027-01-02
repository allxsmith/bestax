import { Link } from 'react-router';
import {
  Button,
  Buttons,
  Container,
  Icon,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  NOW,
  low,
  md,
  s,
  service,
  sum,
  team,
  wd,
} from '../blocks/skelderby-world';
import { Cloth } from '../composites/Cloth';
import { ClothKey } from '../composites/ClothKey';
import { Lending } from '../composites/Lending';
import { NextDone } from '../composites/NextDone';
import { Panel } from '../composites/Panel';
import { ShortGuesses } from '../composites/ShortGuesses';
import { useDesk } from '../composites/desk';
import { useTitle } from '../composites/hooks';
import { holdFocus, useFocusKept } from '../composites/useFocusKept';
import { lateOf, lend, offers, plan } from '../data/plan';
import { hoursInWords, lateInWords, movedInWords } from '../data/write';

export function PlanPage() {
  useTitle('The plan');
  const { desk, jobs, before, hours, usual, isMoved, lendHours, putHoursBack } =
    useDesk();
  const headId = useFocusKept(hours);
  const late = lateOf(jobs);
  const was = lateOf(before).length;
  const loans = offers(desk, hours);
  const best = loans[0];
  const allHours = sum(desk.fixes.map(fix => fix.hours));

  // The headline's second line: what moved hours did, or what they could do.
  let then = '';
  if (isMoved && late.length !== was)
    then = `It was ${was ? low(was) : 'none'}.`;
  else if (best && !isMoved)
    then =
      best.late === late.length
        ? 'Lending can only make them less late.'
        : `Move ${hoursInWords(best.hours)} and ${best.late === 0 ? 'none does' : `${low(best.late)} ${s(best.late, 'does', 'do')}`}.`;

  const offer = best && {
    from: team(best.from).name,
    to: team(best.to).name,
    // Counted with the hours lent, since lending them can make it late.
    isFree: !lateOf(plan(desk, lend(hours, best))).some(
      job => job.team === best.from
    ),
  };
  const lent = movedInWords(hours, usual);

  return (
    <Container className="page-width">
      <div className="plan-head">
        <div>
          <Paragraph className="is-quiet" mb="3">
            {wd(NOW)}, {md(NOW)}. {desk.fixes.length}{' '}
            {s(desk.fixes.length, 'fix', 'fixes')} to do, about {allHours}{' '}
            hours.
          </Paragraph>
          <Title as="h1" id={headId} tabIndex={-1} mb="0">
            {lateInWords(late.length, { still: isMoved && was > 0 })}.
            {then && (
              <>
                <br />
                {then}
              </>
            )}
          </Title>
        </div>
        {(isMoved || offer) && (
          <div className="plan-offer">
            <Paragraph mb="4">
              {isMoved && lent}{' '}
              {best && offer
                ? isMoved
                  ? `${offer.from} could lend ${offer.to} ${hoursInWords(best.hours)}${hours[best.from] < usual[best.from] ? ' more' : ''}.`
                  : `${offer.from} can lend ${offer.to} ${hoursInWords(best.hours)} a week${offer.isFree ? ' and still finish all its own fixes in time' : ''}.`
                : late.length === 0
                  ? 'Nobody else runs late for it.'
                  : 'No loan between two teams would help more.'}
            </Paragraph>
            <Buttons mb="0">
              {best && (
                <Button
                  color="primary"
                  onClick={event => {
                    holdFocus(event);
                    lendHours(best);
                  }}
                >
                  Lend the {hoursInWords(best.hours)}
                </Button>
              )}
              {isMoved && (
                <Button
                  onClick={event => {
                    holdFocus(event);
                    putHoursBack();
                  }}
                >
                  <Icon name="rotate-left" />
                  <span>Put them back</span>
                </Button>
              )}
            </Buttons>
          </div>
        )}
      </div>

      <Cloth />
      <ClothKey />

      <div className="pair is-wide-first">
        <Panel title={late.length ? 'Running late' : 'Nothing runs late'}>
          {late.length === 0 && <Closest />}
          {late.length > 0 && (
            <ul className="lines">
              {late.map(({ fix, dueOn, doneOn, late: days }) => (
                <li key={fix.id} className="late-line">
                  <Link to={`/findings/${fix.id}`}>{fix.title}</Link>
                  <strong className="is-late">
                    {days} {s(days, 'day')} late
                  </strong>
                  <span className="is-quiet">
                    {fix.id}, {service(fix.service).name}. {fix.severity},{' '}
                    {fix.hours} {s(fix.hours, 'hour')}
                  </span>
                  <span className="is-quiet late-dates">
                    Due {md(dueOn)}, done {md(doneOn)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Paragraph className="is-quiet sheet-note">
            Days are working days. A fix is done when its check passes, not when
            the change ships.
          </Paragraph>
        </Panel>
        <Lending loans={loans} late={late.length} />
      </div>
      <div className="pair">
        <ShortGuesses />
        <NextDone />
      </div>
    </Container>
  );
}

/** With nothing late, the fix with the least time to spare. */
function Closest() {
  const { jobs } = useDesk();
  const closest = [...jobs].sort((a, b) => a.due - a.end - (b.due - b.end))[0];
  return (
    <Paragraph className="is-quiet" mb="4">
      {closest
        ? `The closest is ${closest.fix.id}, done ${md(closest.doneOn)} and due ${md(closest.dueOn)}.`
        : 'Every finding is fixed.'}
    </Paragraph>
  );
}
