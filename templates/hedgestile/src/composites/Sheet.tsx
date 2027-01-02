import type { ReactNode } from 'react';
import { Box, Title } from '@allxsmith/bestax-bulma';

/** A white card with a heading, a line under it, and something at its end. */
export function Sheet({
  title,
  text,
  action,
  isFlush = false,
  className = '',
  children,
}: {
  title?: string;
  text?: ReactNode;
  action?: ReactNode;
  /** For rows that run to its edges. */
  isFlush?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <Box className={`sheet ${isFlush ? 'is-flush' : ''} ${className}`}>
      {title && (
        <div className="sheet-head">
          <div>
            <Title as="h2">{title}</Title>
            {text && <p className="is-quiet">{text}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </Box>
  );
}

/** Names on one side and figures on the other, the last one a total. */
export function Sums({
  rows,
  hasTotal = false,
  isBig = false,
}: {
  rows: readonly { name: string; value: string }[];
  hasTotal?: boolean;
  isBig?: boolean;
}) {
  return (
    <dl
      className={`sums ${hasTotal ? 'has-total' : ''} ${isBig ? 'is-big' : ''}`}
    >
      {rows.map(({ name, value }) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
