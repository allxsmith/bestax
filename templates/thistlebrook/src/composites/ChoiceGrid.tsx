import type { ReactNode } from 'react';
import { Grid } from '@allxsmith/bestax-bulma';

/** Radio or checkbox cards in even columns, one under another on a phone. */
export function ChoiceGrid({
  columns = 2,
  children,
}: {
  columns?: 1 | 2 | 3;
  children: ReactNode;
}) {
  return (
    <Grid isFixed fixedColsMobile={1} fixedCols={columns} gap={3} flexGrow="1">
      {children}
    </Grid>
  );
}
