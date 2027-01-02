import type { ReactNode } from 'react';
import { Box, Title } from '@allxsmith/bestax-bulma';

/** A white card with a heading, and something small at its end. */
export function Sheet({
  title,
  aside,
  className = '',
  children,
}: {
  title?: string;
  aside?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <Box className={`sheet ${className}`}>
      {title && (
        <div className="sheet-head">
          <Title as="h2">{title}</Title>
          {aside}
        </div>
      )}
      {children}
    </Box>
  );
}
