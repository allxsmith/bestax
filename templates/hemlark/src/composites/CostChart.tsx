import { BarChart } from '@allxsmith/bestax-charts';
import { formatMoney } from '../blocks/store-kit';

/** What a piece's price is made of, a bar for each cost, in cents. */
export default function CostChart({
  label,
  costs,
}: {
  label: string;
  costs: { name: string; amount: number }[];
}) {
  return (
    <BarChart
      label={label}
      height={240}
      data={costs}
      dataKey="name"
      orientation="vertical"
      series={[{ name: 'amount', label: 'Cost', color: 'primary' }]}
      valueFormatter={value => formatMoney(value)}
      showLabels
      hasXAxis={false}
      grid="none"
    />
  );
}
