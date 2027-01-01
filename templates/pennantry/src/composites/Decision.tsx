import { useId, type ReactNode } from 'react';
import {
  Button,
  Buttons,
  Container,
  Paragraph,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  PLAN_BEFORE,
  PLAN_BETTER,
  bookingsOf,
  isSamePlan,
  placedIn,
  type Plan,
} from '../data/figures';
import { LEFT } from '../data/season';
import { count, money } from '../data/write';
import { useIsPhone } from './hooks';
import { OctoberMoney } from './OctoberMoney';

/** What isn't placed, in words. */
export const freeWords = (free: number) =>
  free > 0 ? `${money(free)} not placed yet` : `All ${money(LEFT)} is placed`;

/** What's left to spend, where it should go, and what that should bring. */
export function Decision({
  plan,
  onPlan,
}: {
  plan: Plan;
  onPlan: (plan: Plan) => void;
}) {
  const headingId = useId();
  const isPhone = useIsPhone();
  const before = bookingsOf(PLAN_BEFORE);
  const better = bookingsOf(PLAN_BETTER);
  const here = bookingsOf(plan);
  const isBefore = isSamePlan(plan, PLAN_BEFORE);
  const isBetter = isSamePlan(plan, PLAN_BETTER);
  const placed = placedIn(plan);
  const bookings = (value: number) => (
    <Strong>{`${count(value)} bookings`}</Strong>
  );

  let words: ReactNode;
  if (isBetter)
    words = (
      <>
        Emails and postcards take the money the billboards and the tired video
        ads were due. That should bring {bookings(better)} by October 31,{' '}
        {count(better - before)} more than the plan we had.
      </>
    );
  else if (isBefore)
    words = (
      <>
        The plan we have should bring {bookings(before)} by October 31. Put the
        same money into emails and postcards instead of billboards and tired
        video ads, and it should bring <Strong>{count(better)}</Strong>.
      </>
    );
  else
    words = (
      <>
        Split this way it should bring {bookings(here)} by October 31. The plan
        we had brings {count(before)}, and the best split we can find brings{' '}
        {count(better)}.
      </>
    );

  return (
    <section className="decision is-band" aria-labelledby={headingId}>
      <Container className="page-width">
        <div className="decision-grid">
          <div>
            <Paragraph className="is-quiet" mb="2">
              Monday, October 19, 09:00
            </Paragraph>
            <Title as="h1" textSize={isPhone ? '3' : '1'} id={headingId} mb="4">
              {isBetter
                ? `${money(LEFT)}, placed where the next dollar brings the most.`
                : `${money(LEFT)} left for October. The billboards ${plan['lakeside-boards'] ? 'shouldn’t get any' : 'get none'} of it.`}
            </Title>
            <Paragraph className="is-quiet decision-words" mb="5">
              {words}
            </Paragraph>
            <Buttons mb="0">
              {/* One button for both, so a press leaves the keyboard on it. */}
              <Button
                color={isBetter ? undefined : 'primary'}
                onClick={() => onPlan(isBetter ? PLAN_BEFORE : PLAN_BETTER)}
              >
                {isBetter
                  ? 'Go back to the plan we had'
                  : 'Use the better split'}
              </Button>
              <Paragraph className="is-quiet" textSize="7">
                {freeWords(LEFT - placed)}
              </Paragraph>
            </Buttons>
            <Paragraph className="is-quiet decision-words" textSize="7" mt="5">
              Estimated from what each campaign has brought for its money
              lately. The further a sum is from what we spend now, the rougher
              the guess.
            </Paragraph>
          </div>
          <div className="decision-chart">
            <OctoberMoney placed={placed} />
          </div>
        </div>
      </Container>
    </section>
  );
}
