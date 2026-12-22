import { useState } from 'react';
import {
  Column,
  Columns,
  Container,
  Section,
  SegmentedControl,
} from '@allxsmith/bestax-bulma';
import { NewsCard } from '../composites/NewsCard.tsx';
import { PageHead } from '../composites/PageHead.tsx';
import { NEWS } from '../data/content.ts';

const FILTERS = ['All', 'Rinks', 'Tournaments', 'League'];

export function News() {
  const [shown, setShown] = useState('All');
  const [first, ...rest] = NEWS.filter(
    article => shown === 'All' || article.category === shown
  );
  return (
    <Section>
      <Container>
        <PageHead
          eyebrow="From the league office"
          icon="newspaper"
          title="News"
          text="Rink changes, tournaments, registration and the people who keep the valley skating."
          actions={
            <SegmentedControl
              aria-label="News category"
              size="small"
              color="primary"
              value={shown}
              onChange={setShown}
            >
              {FILTERS.map(filter => (
                <SegmentedControl.Segment key={filter} value={filter}>
                  {filter}
                </SegmentedControl.Segment>
              ))}
            </SegmentedControl>
          }
        />
        {first && <NewsCard article={first} big level="h2" />}
        <Columns isMultiline mt="5">
          {rest.map(article => (
            <Column
              key={article.slug}
              sizeTablet="half"
              sizeDesktop="one-third"
            >
              <NewsCard article={article} level="h2" />
            </Column>
          ))}
        </Columns>
      </Container>
    </Section>
  );
}
