import { BarChart } from '@allxsmith/bestax-charts';
import { ListItem, Paragraph, UnorderedList } from '@allxsmith/bestax-bulma';
import { dollars } from '../format.ts';
import type { Review } from '../site.ts';
import { REVIEWS } from '../site.ts';

/** One scale for every review, so a bar is as long as its price everywhere. */
const MOST = Math.max(...REVIEWS.flatMap(({ said, paid }) => [said, paid]));

/** What we said and what they paid, as two bars with their figures beside them. A screen reader gets a sentence. */
const SaidAndPaid = ({ said, paid }: Review) => (
  <>
    <Paragraph visibility="sr-only">
      We said {dollars(said)}. They paid {dollars(paid)}.
    </Paragraph>
    <div className="said-paid" aria-hidden>
      <div>
        <span>We said</span>
        <span>They paid</span>
      </div>
      <div className="bars">
        <BarChart
          label="What we said and what they paid"
          orientation="vertical"
          type="stacked"
          height={52}
          data={[
            { who: 'We said', said },
            { who: 'They paid', paid },
          ]}
          dataKey="who"
          series={[
            { name: 'said', label: 'We said', color: 'primary' },
            { name: 'paid', label: 'They paid', color: 'var(--copper)' },
          ]}
          grid="none"
          hasXAxis={false}
          hasYAxis={false}
          hasLegend={false}
          hasTooltip={false}
          xAxisProps={{ domain: [0, MOST] }}
          barProps={{ barSize: 16, radius: [0, 4, 4, 0] }}
          chartProps={{
            margin: { top: 0, right: 0, bottom: 0, left: 0 },
            accessibilityLayer: false,
          }}
        />
      </div>
      <div>
        <strong>{dollars(said)}</strong>
        <strong>{dollars(paid)}</strong>
      </div>
    </div>
  </>
);

export const Reviews = ({ reviews }: { reviews: Review[] }) => (
  <UnorderedList className="reviews">
    {reviews.map(review => (
      <ListItem key={review.who}>
        <blockquote>“{review.words}”</blockquote>
        <Paragraph>
          {review.who}, {review.when}. {review.job}.
        </Paragraph>
        <SaidAndPaid {...review} />
      </ListItem>
    ))}
  </UnorderedList>
);
