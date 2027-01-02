import type { ReactNode } from 'react';
import { Box, Title } from '@allxsmith/bestax-bulma';

/** A white card with a heading, a line under it, and rows to its edges. */
export function Panel({
  title,
  text,
  action,
  isPadded = false,
  children,
}: {
  title?: string;
  text?: ReactNode;
  action?: ReactNode;
  /** Keeps what's in it off its edges, for anything but rows. */
  isPadded?: boolean;
  children?: ReactNode;
}) {
  return (
    <Box p="0" className="sheet">
      {title && (
        <div className="panel-head">
          <div>
            <Title as="h2" textSize="5">
              {title}
            </Title>
            {text && <p className="is-quiet">{text}</p>}
          </div>
          {action}
        </div>
      )}
      {isPadded ? <div className="panel-body">{children}</div> : children}
    </Box>
  );
}

/** A line of a panel: what it is, what it says, and what can be done. */
export function Line({
  label,
  actions,
  children,
}: {
  label: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="line">
      <dt>{label}</dt>
      <dd>
        <div className="line-value">{children}</div>
        {actions && <div className="line-actions">{actions}</div>}
      </dd>
    </div>
  );
}
