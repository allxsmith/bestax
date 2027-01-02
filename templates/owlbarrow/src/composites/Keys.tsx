/** The swatches and dashes the drawings are read with. */
import type { ReactNode } from 'react';

export const Key = ({
  mark,
  children,
}: {
  mark: 'came' | 'line' | 'night' | 'usual' | 'late' | 'dotted';
  children: ReactNode;
}) => (
  <li className="with-mark">
    <span className={`key is-${mark}`} aria-hidden="true" />
    {children}
  </li>
);

export const Keys = ({ children }: { children: ReactNode }) => (
  <ul className="keys is-quiet">{children}</ul>
);
