import { BarChart } from '@allxsmith/bestax-charts';

export const FITS = ['Runs small', 'True to size', 'Runs large'];

/** How buyers said a piece fits, as a share of the answers. */
export default function FitChart({ fits }: { fits: readonly number[] }) {
  const all = fits.reduce((sum, count) => sum + count, 0);
  return (
    <BarChart
      label="How it fits, by share of buyers"
      height={150}
      data={FITS.map((fit, at) => ({
        fit,
        share: Math.round((fits[at] / all) * 100),
      }))}
      dataKey="fit"
      series={[{ name: 'share', label: 'Buyers', color: 'primary' }]}
      valueFormatter={value => `${String(value)}%`}
      showLabels
      hasYAxis={false}
      gridAxis="none"
    />
  );
}
