import type { ReactNode } from 'react';
import { DescriptionList } from '@allxsmith/bestax-bulma';

/** Rows with a name on the left and a figure, or a few words, on the right. */
export const Lines = ({
  rows,
  className = '',
}: {
  rows: { id: string; label: ReactNode; value: ReactNode }[];
  className?: string;
}) => (
  <DescriptionList orientation="horizontal" className={`lines ${className}`}>
    {rows.map(({ id, label, value }) => (
      <DescriptionList.Item key={id} label={label} value={value} />
    ))}
  </DescriptionList>
);
