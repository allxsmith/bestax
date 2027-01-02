import { Column, Columns, Container, Title } from '@allxsmith/bestax-bulma';
import { Faq } from '../blocks/faq';
import { PageHead } from '../composites/PageHead.tsx';
import { PourBack, RuleList } from '../composites/Words.tsx';
import { QUESTIONS } from '../site.ts';

export const Rules = () => (
  <Container className="well">
    <PageHead title="Rules and questions">
      Few enough to read, and there so the tank lasts the day.
    </PageHead>
    <Columns isDesktop className="pair is-wide">
      <Column sizeDesktop={5}>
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
          <Faq questions={QUESTIONS} />
        </div>
      </Column>
    </Columns>
    <div className="part">
      <PourBack />
    </div>
  </Container>
);
