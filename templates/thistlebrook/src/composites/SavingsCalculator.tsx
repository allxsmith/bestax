// The savings page's calculator: three sliders, and a chart of what the money
// grows to beside what was put in.
import { useId, useState } from 'react';
import {
  Block,
  Column,
  Columns,
  DescriptionList,
  Flex,
  Slider,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { AreaChart } from '@allxsmith/bestax-charts';
import { ChartNote, ChartPanel } from '../blocks/chart-panel';
import { dollars } from '../blocks/fintech-kit';
import { SectionBox } from '../blocks/section-box';
import { SAVINGS_APY, growth, percent } from '../data/rates';

const years = (count: number) => `${count} ${count === 1 ? 'year' : 'years'}`;

function Amount({
  label,
  value,
  say,
  ...slider
}: {
  label: string;
  value: number;
  say: (value: number) => string;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  const id = useId();
  return (
    <Block mb="5">
      <Flex justifyContent="space-between" alignItems="baseline" gap="3">
        <Span id={id}>{label}</Span>
        <Strong>{say(value)}</Strong>
      </Flex>
      <Slider
        {...slider}
        aria-labelledby={id}
        value={value}
        color="primary"
        getAriaValueText={say}
      />
    </Block>
  );
}

export function SavingsCalculator() {
  const [start, setStart] = useState(2000);
  const [monthly, setMonthly] = useState(200);
  const [length, setLength] = useState(10);
  const points = growth({ start, monthly, years: length });
  const { saved, total } = points[points.length - 1];
  return (
    <Columns>
      <Column sizeDesktop="one-third">
        <SectionBox
          icon="calculator"
          title="What yours could grow to"
          style={{ height: '100%' }}
        >
          <Amount
            label="Start with"
            value={start}
            say={dollars}
            min={0}
            max={20000}
            step={500}
            onChange={setStart}
          />
          <Amount
            label="Add each month"
            value={monthly}
            say={dollars}
            min={0}
            max={1000}
            step={25}
            onChange={setMonthly}
          />
          <Amount
            label="For how long"
            value={length}
            say={years}
            min={1}
            max={30}
            step={1}
            onChange={setLength}
          />
          <DescriptionList hasDividers orientation="horizontal">
            <DescriptionList.Item label="You put in" value={dollars(saved)} />
            <DescriptionList.Item
              label="Interest"
              value={dollars(total - saved)}
            />
          </DescriptionList>
        </SectionBox>
      </Column>
      <Column sizeDesktop="two-thirds">
        <ChartPanel
          icon="chart-area"
          title="Savings, year by year"
          figure={<Span role="status">{dollars(total)}</Span>}
          figureLabel={`after ${years(length)}`}
          style={{ height: '100%' }}
        >
          <AreaChart
            label="Savings by year, with interest and without"
            data={points}
            dataKey="year"
            series={[
              { name: 'total', label: 'With interest', color: 'success' },
              { name: 'saved', label: 'What you put in', color: 'primary' },
            ]}
            valueFormatter={dollars}
            hasGradient
            hasLegend
            height={300}
          />
          <ChartNote>
            At {percent(SAVINGS_APY)} the whole time. A demo rate, and a real
            one would move.
          </ChartNote>
        </ChartPanel>
      </Column>
    </Columns>
  );
}
