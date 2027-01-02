import type { ReactNode } from 'react';
import { Icon } from '@allxsmith/bestax-bulma';

/** A line that points at what to do next, or warns in the stiles' color. */
export function Tip({
  isWarning = false,
  children,
}: {
  isWarning?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={isWarning ? 'tip is-warning' : 'tip'}>
      <Icon name={isWarning ? 'triangle-exclamation' : 'arrow-right'} />
      <p>{children}</p>
    </div>
  );
}
