import { Button, Paragraph } from '@allxsmith/bestax-bulma';
import { low, team } from '../blocks/skelderby-world';
import type { Loan } from '../data/plan';
import { Panel } from './Panel';
import { useDesk } from './desk';
import { holdFocus } from './useFocusKept';

/** A mark for each fix late now, filled for the ones still late with a loan. */
const Marks = ({ count, of }: { count: number; of: number }) => (
  <span className="marks" aria-hidden="true">
    {Array.from({ length: of }, (_, place) => (
      <span key={place} className={place < count ? 'is-left' : undefined} />
    ))}
  </span>
);

/** What each loan between two teams would do, the best first. */
export function Lending({ loans, late }: { loans: Loan[]; late: number }) {
  const { lendHours } = useDesk();
  return (
    <Panel title="What lending would do">
      {loans.length === 0 ? (
        <Paragraph className="is-quiet">
          {late === 0
            ? 'Nothing needs it. Every fix is in time.'
            : 'No loan between two teams would help.'}
        </Paragraph>
      ) : (
        <ul className="lines">
          {loans.map(loan => {
            const from = team(loan.from).name;
            const to = team(loan.to).name;
            return (
              <li key={`${loan.from} ${loan.to}`} className="loan-line">
                <div>
                  <strong>
                    {from} lends {to} {loan.hours}h
                  </strong>
                  <span className="with-mark is-quiet">
                    <Marks count={loan.late} of={late} />
                    {loan.late === late
                      ? `still ${low(late)}, by fewer days`
                      : `${loan.late || 'none'} late`}
                  </span>
                </div>
                <Button
                  aria-label={`Lend ${to} ${loan.hours} hours from ${from}`}
                  onClick={event => {
                    holdFocus(event);
                    lendHours(loan);
                  }}
                >
                  Lend
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
