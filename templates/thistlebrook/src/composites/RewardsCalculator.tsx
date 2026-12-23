// The card page's calculator: a slider for what a visitor spends in a month,
// the cash back a year of it earns on the Everyday card, and where it comes
// from as bars.
import { useState } from 'react';
import {
  Column,
  Columns,
  Flex,
  Paragraph,
  Slider,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { BarChart } from '@allxsmith/bestax-charts';
import { dollars } from '../blocks/fintech-kit';
import { SectionBox } from '../blocks/section-box';

/** How a month's spending splits, and what each part earns back. */
const SPLIT = [
  { category: 'Groceries', share: 0.3, rate: 0.03 },
  { category: 'Dining', share: 0.15, rate: 0.02 },
  { category: 'Bills', share: 0.3, rate: 0.02 },
  { category: 'Other', share: 0.25, rate: 0.02 },
];

export function RewardsCalculator() {
  const [spend, setSpend] = useState(1800);
  const rows = SPLIT.map(({ category, share, rate }) => ({
    category,
    earned: Math.round(spend * share * rate * 12),
  }));
  const total = rows.reduce((sum, row) => sum + row.earned, 0);
  return (
    <SectionBox
      title="What you'd earn"
      icon="calculator"
      note="Move the slider to what you spend in a month."
      style={{ height: '100%' }}
    >
      <Flex justifyContent="space-between" alignItems="baseline" gap="3">
        <Paragraph id="spend-label">You spend about</Paragraph>
        <Strong textSize="5">{dollars(spend)} a month</Strong>
      </Flex>
      <Slider
        aria-labelledby="spend-label"
        min={200}
        max={4000}
        step={100}
        value={spend}
        onChange={setSpend}
        color="primary"
        getAriaValueText={value => `${dollars(value)} a month`}
      />
      {/* A slider draws a mark's own label at half strength, too pale to read,
          so the two ends are written here. */}
      <Flex justifyContent="space-between" aria-hidden="true">
        <Span textSize="7">$200</Span>
        <Span textSize="7">$4,000</Span>
      </Flex>
      <Columns isVCentered mt="4" mb="0">
        <Column isNarrow>
          <Paragraph textSize="7" textColor="grey">
            You&apos;d earn about
          </Paragraph>
          <Paragraph
            textSize="2"
            textWeight="bold"
            textColor="primary"
            colorShade="on-scheme"
            role="status"
          >
            {dollars(total)}
          </Paragraph>
          <Paragraph textSize="7" textColor="grey">
            a year, in demo dollars
          </Paragraph>
        </Column>
        <Column>
          <BarChart
            label="Cash back a year, by where you spend"
            data={rows}
            dataKey="category"
            series={[{ name: 'earned', label: 'Cash back', color: 'primary' }]}
            valueFormatter={dollars}
            hasLegend={false}
            height={180}
          />
        </Column>
      </Columns>
    </SectionBox>
  );
}
