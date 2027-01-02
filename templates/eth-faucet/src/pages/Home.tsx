import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Column,
  Columns,
  Container,
  Icon,
  Link,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { Faq } from '../blocks/faq';
import { ClaimSteps } from '../composites/ClaimSteps.tsx';
import { ClaimTable } from '../composites/ClaimTable.tsx';
import { DaysChart } from '../composites/DaysChart.tsx';
import { Hero, MoreFigures } from '../composites/Hero.tsx';
import { LevelChart } from '../composites/LevelChart.tsx';
import { TryEveryState } from '../composites/TryEveryState.tsx';
import { PourBack, RuleList } from '../composites/Words.tsx';
import { useFaucet } from '../faucet.tsx';
import { fittings } from '../fittings';
import type { Claim } from '../fittings/types.ts';
import { number } from '../format.ts';
import { QUESTIONS } from '../site.ts';

const LATEST = 6;
const FEW = 4;

export function Home() {
  const { level, activity, claim } = useFaucet();
  const [latest, setLatest] = useState<Claim[]>([]);
  const state = claim?.state;
  useEffect(() => {
    let isOver = false;
    fittings.payout
      .claims({ days: 1, from: 0, count: LATEST })
      .then(page => !isOver && setLatest(page.claims))
      .catch(() => undefined);
    return () => {
      isOver = true;
    };
  }, [activity, state]);
  return (
    <>
      <Hero />
      <Container className="well">
        <ClaimSteps />
        <div className="try-row">
          <TryEveryState />
        </div>
        <MoreFigures />

        {level && activity && (
          <section id="when" className="part">
            <Title as="h2" mb="0">
              When to come
            </Title>
            <Paragraph className="is-quiet" mb="5">
              The tank fills once a day. This is how long it lasts.
            </Paragraph>
            <Columns isDesktop className="pair">
              <Column>
                <LevelChart level={level} activity={activity} />
              </Column>
              <Column>
                <DaysChart level={level} activity={activity} />
              </Column>
            </Columns>
          </section>
        )}

        <section className="part">
          <div className="part-head">
            <div>
              <Title as="h2" mb="0">
                Latest claims
              </Title>
              <Paragraph className="is-quiet">
                {activity
                  ? `${number(activity.claimsToday)} so far today`
                  : ' '}
              </Paragraph>
            </div>
            <Link as={RouterLink} to="/claims" className="onward">
              <span>Every claim</span>
              <Icon name="arrow-right" size="small" />
            </Link>
          </div>
          <ClaimTable claims={latest} caption="The latest claims" />
        </section>

        <Columns isDesktop className="part pair is-wide">
          <Column>
            <Title as="h2" mb="4">
              The rules
            </Title>
            <RuleList />
          </Column>
          <Column>
            <Title as="h2" mb="4">
              Questions
            </Title>
            <div className="questions">
              <Faq questions={QUESTIONS.slice(0, FEW)} />
            </div>
          </Column>
        </Columns>

        <div className="part">
          <PourBack />
        </div>
      </Container>
    </>
  );
}
