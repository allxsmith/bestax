import type { ReactNode } from 'react';

/** What a line or a dot on a chart is, in words beside a piece of it. */
export const Key = ({
  color,
  shape = 'line',
  children,
}: {
  color: string;
  shape?: 'line' | 'dashes' | 'dot' | 'ring' | 'square';
  children: ReactNode;
}) => (
  <li>
    <span className={`key is-${shape}`} style={{ color }} aria-hidden="true" />
    {children}
  </li>
);

export const Keys = ({ children }: { children: ReactNode }) => (
  <ul className="keys" role="list">
    {children}
  </ul>
);

export const PENS = (
  <Keys>
    <Key color="var(--thaw-red)">Inside</Key>
    <Key color="var(--thaw-blue)">Outside</Key>
    <Key color="var(--bulma-text-strong)">Target</Key>
  </Keys>
);
